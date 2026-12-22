const env = (name: string) => Deno.env.get(name) || "";
const db = env("SUPABASE_URL");
const admin = env("SUPABASE_SERVICE_ROLE_KEY");
const apiVersion = "2025-01-01";
const paymentMode = () => env("CASHFREE_ENVIRONMENT").trim().toLowerCase();
const provider = () => paymentMode()==="production"?"https://api.cashfree.com/pg":"https://sandbox.cashfree.com/pg";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type", "Cache-Control":"no-store", "Content-Type":"application/json"};

class Problem extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status=status; }
}
function requireValue(condition: unknown, status: number, message: string): asserts condition {
  if (!condition) throw new Problem(status, message);
}
function response(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {status,headers});
}
async function database(path: string, payload?: unknown) {
  const result = await fetch(db + "/rest/v1/" + path, {
    method: payload === undefined ? "GET" : "POST",
    headers: {apikey:admin,Authorization:"Bearer "+admin,"Content-Type":"application/json"},
    body: payload === undefined ? undefined : JSON.stringify(payload)
  });
  if (!result.ok) {
    const detail = await result.json().catch(()=>({}));
    if (detail.code === "P0001") throw new Problem(409, detail.message);
    console.error("Database operation failed", result.status, detail.code);
    throw new Problem(503,"BOOKIVO could not complete this request. Please retry.");
  }
  const text = await result.text();
  return text ? JSON.parse(text) : null;
}
async function customer(request: Request) {
  const authorization = request.headers.get("Authorization") || "";
  requireValue(authorization.startsWith("Bearer "),401,"Sign in to continue.");
  const r = await fetch(db+"/auth/v1/user",{headers:{apikey:env("SUPABASE_ANON_KEY"),Authorization:authorization}});
  requireValue(r.ok,401,"Sign in again to continue.");
  const user = await r.json();
  requireValue(uuid.test(user.id) && user.email_confirmed_at && !user.is_anonymous,401,"Verify your account email to continue.");
  const gate=await fetch(db+"/rest/v1/rpc/bv_session_current",{method:"POST",headers:{apikey:env("SUPABASE_ANON_KEY"),Authorization:authorization,"Content-Type":"application/json"},body:"{}"});
  requireValue(gate.ok && await gate.json()===true,401,"This session ended. Sign in again.");
  return user;
}
function paymentSettings() {
  requireValue(["sandbox","production"].includes(paymentMode()) && env("CASHFREE_APP_ID") && env("CASHFREE_SECRET_KEY") && /^https:\/\//.test(env("BOOKIVO_SITE_URL")),503,"Checkout is awaiting merchant configuration.");
}
async function cashfree(path: string, body?: unknown, key?: string, allowMissing = false) {
  const h: Record<string,string> = {"x-api-version":apiVersion,"x-client-id":env("CASHFREE_APP_ID"),"x-client-secret":env("CASHFREE_SECRET_KEY"),"Content-Type":"application/json"};
  if(key) h["x-idempotency-key"]=key;
  const r = await fetch(provider() + path, {method:body ? "POST":"GET",headers:h,body:body ? JSON.stringify(body):undefined});
  if(allowMissing && r.status===404)return null;
  if(!r.ok) {
    const detail=await r.json().catch(()=>null);
    const code=String(detail?.code||"");
    const reason=code+" "+String(detail?.message||"");
    const field=reason.match(/order_expiry_time|expiry|order_id|customer_name|customer_email|customer_phone|customer_id|return_url|notify_url|order_amount|idempotency|time limit/i)?.[0]||"unknown";
    console.error("Cashfree request failed",body?"create":"fetch",r.status,r.headers.get("x-request-id"),
      /^[a-z_]{2,65}$/.test(code)?code:"unknown",field);
    if(r.status===400 && /customer_(phone|email|name)/.test(field))throw new Problem(400,"Please check your "+field.slice(9)+" and try again.");
    if(r.status===401||r.status===403)throw new Problem(502,"Cashfree could not authenticate this payment request. Please contact BOOKIVO support.");
    throw new Problem(502,"Cashfree could not confirm this order. Retry with the same checkout.");
  }
  return await r.json();
}
async function readOrder(id: string, userId?: string) {
  requireValue(uuid.test(id),400,"Invalid order ID.");
  const rows = await database("bv_orders?id=eq."+id+(userId?"&user_id=eq."+userId:"")+"&limit=1");
  requireValue(rows.length,404,"Order unavailable.");
  return rows[0];
}
async function reconcile(id: string, event?: {id:string;kind:string;attempt:string}) {
  const order=await readOrder(id);
  const actual=await cashfree("/orders/"+id,undefined,undefined,true);
  if(!actual){
    if(Date.now()-Date.parse(order.created_at)<900000)return {status:order.status};
    await database("rpc/bv_settle",{p_id:id,p_status:"expired",p_currency:"INR",p_amount:order.amount,p_event:id+":no-session",p_kind:"Provider session never created"});
    return {status:(await readOrder(id)).status};
  }
  requireValue(actual.order_id===id && actual.customer_details.customer_id===order.user_id &&
    actual.order_currency==="INR" && Math.round(Number(actual.order_amount)*100)===order.amount,409,"Order verification failed.");
  let status="pending";
  if(actual.order_status==="PAID") {
    const payments=await cashfree("/orders/"+id+"/payments");
    requireValue(payments.some((p:Record<string,unknown>)=>p.order_id===id && p.payment_status==="SUCCESS" &&
      p.payment_currency==="INR" && Math.round(Number(p.payment_amount)*100)===order.amount),409,"Waiting for confirmed payment.");
    status="paid";
  } else if(actual.order_status==="EXPIRED") status="expired";
  else if(actual.order_status==="TERMINATED") status="cancelled";
  else if(event?.attempt==="FAILED" || (order.status==="failed" && actual.order_status==="ACTIVE")) status="failed";
  if(event || status!==order.status) {
    await database("rpc/bv_settle",{p_id:id,p_status:status,p_currency:"INR",p_amount:order.amount,p_event:event?.id||id+":"+status,p_kind:event?.kind||"order reconciliation"});
  }
  return {status:(await readOrder(id)).status};
}
async function webhook(request: Request, raw: Uint8Array) {
  paymentSettings();
  const ts=request.headers.get("x-webhook-timestamp")||"";
  const sig=request.headers.get("x-webhook-signature")||"";
  requireValue(/^\d{10,13}$/.test(ts) && sig.length===44,401,"Invalid signature.");
  const prefix=new TextEncoder().encode(ts);
  const bytes=new Uint8Array(prefix.length+raw.length);
  bytes.set(prefix); bytes.set(raw,prefix.length);
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env("CASHFREE_SECRET_KEY")),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  let signature: Uint8Array;
  try { signature=Uint8Array.from(atob(sig),c=>c.charCodeAt(0)); } catch { throw new Problem(401,"Invalid signature."); }
  requireValue(await crypto.subtle.verify("HMAC",key,signature,bytes),401,"Invalid signature.");
  const event=JSON.parse(new TextDecoder().decode(raw));
  if(!["PAYMENT_SUCCESS_WEBHOOK","PAYMENT_FAILED_WEBHOOK","PAYMENT_USER_DROPPED_WEBHOOK"].includes(event.type))return {received:true};
  const order=event.data?.order, pay=event.data?.payment;
  requireValue(uuid.test(order?.order_id) && pay?.cf_payment_id && pay.payment_currency==="INR",400,"Invalid payment event.");
  const local=await readOrder(order.order_id);
  requireValue(order.order_currency==="INR" && Math.round(Number(order.order_amount)*100)===local.amount,409,"Amount mismatch.");
  const eventId=local.id+":"+pay.cf_payment_id+":"+event.type;
  const seen=await database("bv_events?select=event_id&processing_status=eq.processed&event_id=eq."+encodeURIComponent(eventId));
  if(!seen.length){
    try { await reconcile(local.id,{id:eventId,kind:event.type,attempt:pay.payment_status}); }
    catch(error){
      await database("rpc/bv_event_error",{p_event:eventId,p_id:local.id,p_kind:event.type,p_detail:error instanceof Problem?error.message:"Reconciliation temporarily unavailable"});
      throw error;
    }
  }
  return {received:true};
}
async function prepareImages(images:unknown,ip:string){
  if(images===undefined)return null;
  requireValue(Array.isArray(images)&&images.length>0&&images.length<=2,400,'Choose one or two images.');
  await limit('support-upload:'+ip,10,3600);
  for(const file of images){
    requireValue(typeof file==='string' && /^data:image\/(png|jpeg);base64,/.test(file),400,'Only PNG and JPEG allowed.');
    let bytes='';
    try{bytes=atob(file.slice(file.indexOf(',')+1))}catch{}
    const png=file.startsWith('data:image/png;');
    requireValue(bytes.length<5000000 && bytes.length>24 && (png?
      bytes.startsWith('\x89PNG\r\n\x1a\n') && bytes.slice(12,16)==='IHDR' && bytes.slice(-8,-4)==='IEND':
      bytes.startsWith('\xff\xd8\xff') && bytes.endsWith('\xff\xd9')),400,'Invalid image or file over the size limit.');
  }
  const key=Deno.env.get('BOOKIVO_KV_TOKEN');
  requireValue(key,503,'Attachments unavailable. Please remove images and retry.');
  return async (id:string)=>{
    requireValue(uuid.test(id),400,'Invalid ticket.');
    const r=await fetch('https://api.cloudflare.com/client/v4/accounts/d0a0c95982a0df02cb36b0cf73c2dd20/storage/kv/namespaces/f833c3d28be5470ba5de7261fcf81f94/values/support-'+id+'?expiration_ttl=2592000',{method:'PUT',headers:{Authorization:'Bearer '+key,'Content-Type':'application/octet-stream'},body:JSON.stringify(images),signal:AbortSignal.timeout(15000)});
    requireValue(r.ok,503,'Could not save images. Please try again.');
  };
}
async function requestBytes(request: Request) {
  const reader=request.body?.getReader();
  if(!reader)return new Uint8Array();
  const parts: Uint8Array[]=[];
  let size=0;
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    size+=value.length;
    if(size>(new URL(request.url).pathname.endsWith("/attachments")?13400000:65536)){await reader.cancel();throw new Problem(413,"Request too large.");}
    parts.push(value);
  }
  const raw=new Uint8Array(size);
  let offset=0;
  for(const part of parts){raw.set(part,offset);offset+=part.length;}
  return raw;
}
async function digest(value:string){
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}
async function limit(key:string,maximum:number,seconds:number){
  requireValue(await database("rpc/bv_limit",{k1:key,maximum,seconds}),429,"Please wait before trying again.");
}
async function guestOwner(token:string,orderId:string){
 requireValue(uuid.test(token||'')&&uuid.test(orderId||''),401,"Start checkout again.");
 const [row]=await database("bv_guest_checkout?order_id=eq."+orderId+"&proof=eq."+await digest(token)+"&expires=gt."+encodeURIComponent(new Date().toISOString()));
 requireValue(row,401,"This checkout session expired. Start checkout again.");
 return {id:row.user_id,email:row.email};
}
Deno.serve(async request=>{
  if(request.method==="OPTIONS") return new Response(null,{headers});
  try {
    requireValue(request.method==="POST",405,"Use POST.");
    const raw=await requestBytes(request);
    if(new URL(request.url).pathname.endsWith("/webhook"))return response(await webhook(request,raw));
    const body=JSON.parse(new TextDecoder().decode(raw));
    if(new URL(request.url).pathname.endsWith("/attachments"))requireValue(["contact","ticket"].includes(body.action),400,"Invalid action.");
    const [controls]=await database("bv_controls?id=eq.1&select=disabled");
    requireValue(!controls?.disabled,503,"BOOKIVO is temporarily unavailable.");
    const ip=await digest(request.headers.get("cf-connecting-ip")||request.headers.get("x-forwarded-for")?.split(",").pop()?.trim()||"shared");
    if(body.action==="account-exists"){
      const email=String(body.email||"").trim().toLowerCase();
      requireValue(email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),400,"Enter a valid email.");
      await limit("account-check:"+ip,10,60);
      return response({exists:!!await database("rpc/bv_guest_owner",{address:email})});
    }
    if(body.action==="guest-start"){
      const email=String(body.email||"").trim().toLowerCase();
      requireValue(uuid.test(body.id||'')&&uuid.test(body.token||'')&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),400,"Enter a valid checkout email.");
      const [prior]=await database("bv_guest_checkout?order_id=eq."+body.id);
      const proof=await digest(body.token);
      if(prior){requireValue(prior.proof===proof&&prior.email===email&&Date.parse(prior.expires)>Date.now(),409,"Start a new checkout.");return response({ready:true});}
      const existing=await database("bv_orders?id=eq."+body.id+"&select=id");requireValue(!existing.length,409,"Start a new checkout.");
      let id=await database("rpc/bv_guest_owner",{address:email});
      if(!id){
        // Protect creation of new Auth identities separately from order attempts.
        await limit("guest-registration:"+ip,12,600);
        await fetch(db+"/auth/v1/admin/users",{method:"POST",headers:{apikey:admin,Authorization:"Bearer "+admin,"Content-Type":"application/json"},body:JSON.stringify({email,email_confirm:false})});id=await database("rpc/bv_guest_owner",{address:email});}
      requireValue(id,503,"Could not prepare checkout. Please retry.");
      await database("bv_guest_checkout",{order_id:body.id,user_id:id,email,proof,expires:new Date(Date.now()+7*86400000).toISOString()});return response({ready:true});
    }
    if(body.action==="coupon"){
      await limit("coupon:"+ip,60,60);
      const code=String(body.code||"").trim().toUpperCase();
      const invalid=(message:string)=>response({valid:false,message});
      if(!code)return invalid("Enter a coupon code.");
      if(code==="PARTNER_PATTERN"||!/^[A-Z0-9_-]{1,32}$/.test(code))return invalid("You entered the wrong coupon code.");
      requireValue(Array.isArray(body.books)&&body.books.length>0&&body.books.length<=20&&body.books.every((id:unknown)=>typeof id==="string"&&/^[a-z0-9-]{1,80}$/.test(id)),400,"Select an ebook first.");
      if(code==="MASTER_SERIES"){
        const allowed=['book-5','book-6','book-8','book-9','book-10','book-11','book-12'];
        if(![3,7].includes(body.books.length)||new Set(body.books).size!==body.books.length||!body.books.every((id:string)=>allowed.includes(id)))return invalid("Choose three or seven Master ebooks.");
        return response({valid:true,message:"Master Series applied.",offer:{code,auto:false,listed:false,show_product:false,book_ids:body.books}});
      }
      let [offer]=await database("bv_offers?code=eq."+encodeURIComponent(code));
      if(!offer && /^BOOKIVO[0-9]{3,}$/.test(code))[offer]=await database("bv_offers?code=eq.PARTNER_PATTERN");
      if(!offer)return invalid("You entered the wrong coupon code.");
      if(!offer.enabled)return invalid("This coupon has been disabled.");
      if(offer.expires&&Date.parse(offer.expires)<=Date.now())return invalid("This coupon has expired.");
      if(offer.starts&&Date.parse(offer.starts)>Date.now())return invalid("This coupon is not active yet.");
      if(offer.day19&&new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',day:'numeric'}).format(new Date())!=='19')return invalid("This coupon is available only on the 19th of the month.");
      const books=await database("bv_books?active=eq.true&select=id,price_paise");
      const eligible=books.filter((b:any)=>b.id!=='book-4'&&body.books.includes(b.id)&&(!offer.book_ids||offer.book_ids.includes(b.id)));
      if(!eligible.length)return invalid("This coupon is not available for the selected book.");
      if(!eligible.some((b:any)=>b.price_paise>offer.minimum))return invalid("This coupon requires an eligible ebook priced above INR "+(offer.minimum/100)+".");
      return response({valid:true,message:"Coupon applied successfully.",offer:{code,percent:offer.percent,minimum:offer.minimum,cap:offer.cap,book_ids:offer.book_ids,auto:offer.auto}});
    }
    // Older storefront bundles post here. Preserve their POST body on the same Supabase origin.
    if(body.action==="prime"){
      return new Response(null,{status:307,headers:{...headers,Location:db+"/functions/v1/bookivo-prime"}});
    }
    if(body.action==="guest-replies"){
      await limit("replies:"+ip,30,60);
      requireValue(Array.isArray(body.ids)&&body.ids.length>0&&body.ids.length<=15&&body.ids.every((v:any)=>typeof v==="string"&&uuid.test(v)),400,"Invalid reference.");
      return response(await database("bv_contact_inbox?id=in.("+body.ids.join(",")+")&select=topic,bv_admin_replies(body)&order=created_at.desc"));
    }
    if(body.action==="contact"){
      const email=String(body.email||"").trim().toLowerCase();
      requireValue(email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),400,"Enter a valid email address.");
      await limit(body.action+":"+ip,12,3600);await limit(body.action+":total",200,3600);
      if(body.action==="contact"){
        requireValue(["Creating Account","Bookivo Web Features","Coupons & Bits","Payment Issue","Others"].includes(body.topic)&&typeof body.message==="string"&&body.message.trim()&&body.message.length<=1000,400,"Select a category and enter a message.");
        const id=crypto.randomUUID();
        const save=await prepareImages(body.images,ip);
        if(save)await save(id);
        await database("bv_contact_inbox",{id,email,name:String(body.name||"Reader").slice(0,100),topic:body.topic,message:body.message.trim()});
        return response({id});
      }
    }
    const guest=!!body.guestToken && ["checkout","status","guest-library"].includes(body.action);
    const user=guest?await guestOwner(body.guestToken,body.id):await customer(request);
    if(guest && body.action==="guest-library"){
      const ord=await readOrder(body.id,user.id);
      requireValue(ord.status==="paid",403,"Payment has not been confirmed.");
      const rows=await database("bv_library?user_id=eq."+user.id+"&order_id=eq."+ord.id+"&revoked_at=is.null&select=book_id,last_page,reading_status,purchased_at");
      const pdfBooks=await database("bv_books?id=in.(book-3,book-4,book-5,book-6,book-8,book-9,book-10,book-11,book-12,audio-5,audio-6,audio-8,audio-9,audio-10,audio-11,audio-12)&select=id,storage_prefix");
      const files=Object.fromEntries(pdfBooks.map((b:any)=>[b.id,b.storage_prefix]));
      const eligible=rows.filter((r:any)=>Object.hasOwn(files,r.book_id));
      if(!body.book)return response({rows:eligible});
      requireValue(eligible.some((r:any)=>r.book_id===body.book),403,"This ebook is not in this purchase.");
      const signed=await fetch(db+"/storage/v1/object/sign/bookivo-private-books/"+files[body.book]+(body.book.startsWith("audio-")?"/summary.mp3":"/book.pdf"),{
        method:"POST",headers:{apikey:admin,Authorization:"Bearer "+admin,"Content-Type":"application/json"},body:JSON.stringify({expiresIn:120})
      });
      requireValue(signed.ok,503,"Could not prepare this file.");
      const {signedURL}=await signed.json();
      return response({url:db+"/storage/v1"+signedURL});
    }
    if(guest && body.action==="checkout")requireValue(body.bits===0 && user.email===String(body.email).toLowerCase(),400,"Use the checkout email entered for this order.");
    if(body.action==="ticket"){
      requireValue(typeof body.message==="string" && body.message.trim().length>0 && body.message.length<=1000 &&
        (!body.id || uuid.test(body.id)),400,"Enter a message of up to 1,000 characters.");
      const name=String(body.name || user.user_metadata?.username || "Reader").trim().slice(0,100);
      requireValue(!body.id||!body.images,400,"Only new tickets accept images.");
      const save=await prepareImages(body.images,ip);
      const id=await database("rpc/bv_ticket",{p_user:user.id,p_id:body.id||null,p_name:name||"Reader",p_email:user.email,
        p_title:String(body.subject||"Contact BOOKIVO").slice(0,150),p_topic:String(body.topic||"Others").slice(0,60),p_message:body.message.trim()});
      if(save)try{await save(id)}catch{return response({id,warning:"Ticket saved but the image upload failed. Please mention this in your reply."})}
      return response({id});
    }
    if(body.action==="review"){
      requireValue(typeof body.bookId==="string" && body.bookId.length<=80 && Number.isInteger(body.rating) && body.rating>=1 && body.rating<=5 &&
        typeof body.title==="string" && body.title.trim().length>=1 && body.title.length<=150 &&
        typeof body.body==="string" && body.body.trim().length>=1 && body.body.length<=2000,400,"Enter a rating, title and review.");
      const name=String(user.user_metadata?.username || user.user_metadata?.full_name || "BOOKIVO reader").trim().slice(0,100) || "BOOKIVO reader";
      await database("rpc/bv_review",{p_user:user.id,p_book:body.bookId,p_name:name,p_rating:body.rating,p_title:body.title.trim(),p_body:body.body.trim()});
      return response({saved:true});
    }
    if(body.action==="progress") {
      requireValue(typeof body.book==="string" && body.book.length<=80 && Number.isInteger(body.page) && Number.isInteger(body.revision),400,"Invalid page.");
      return response({revision:await database("rpc/bv_progress",{p_user:user.id,p_book:body.book,p_page:body.page,p_state:body.state,p_revision:body.revision})});
    }
    if(body.action==="welcome") {
      requireValue(typeof body.claim==="boolean",400,"Invalid selection.");
      return response({state:await database("rpc/bv_welcome",{p_user:user.id,p_claim:body.claim})});
    }
    paymentSettings();
    if(body.action==="status"){
      const ord=await readOrder(body.id,user.id);
      const state=["paid","expired","cancelled"].includes(ord.status)?{status:ord.status}:await reconcile(ord.id);
      const items=state.status==='paid'?await database('bv_order_items?order_id=eq.'+ord.id+'&select=book_id'):[];
      return response({...state,amount:ord.amount,items:items.map((i:any)=>({id:i.book_id}))});
    }
    requireValue(body.action==="checkout",400,"Unknown request.");
    if(paymentMode()==="sandbox")requireValue(env("BOOKIVO_SANDBOX_TESTERS").split(",").map(s=>s.trim()).includes(user.id),403,"Checkout is currently open to sandbox testers.");
    requireValue(uuid.test(body.id) && Array.isArray(body.books) && body.books.length>0 && body.books.length<=20 &&
      body.books.every((s:unknown)=>typeof s==="string" && /^[a-z0-9-]{1,80}$/.test(s)) &&
      (body.phone==null || body.phone==="" || (typeof body.phone==="string" && /^[6-9]\d{9}$/.test(body.phone))) && typeof body.name==="string" && body.name.trim().length>0 && body.name.length<=100 &&
      Number.isSafeInteger(body.expectedAmount) && body.expectedAmount>=0 && Number.isInteger(body.bits) && body.bits>=0 && body.bits<=100000 && typeof body.coupon==="string" && body.coupon.length<=32,400,"Check your order details.");
    const ord=await database("rpc/bv_prepare",{p_user:user.id,p_id:body.id,p_books:body.books,p_coupon:body.coupon.toUpperCase(),p_bits:body.bits,p_expected:body.expectedAmount});
    if(guest)requireValue(ord.id===body.id,409,"This payment session has ended.");
    requireValue(ord.amount===body.expectedAmount,409,"The total changed. Refresh checkout.");
    if(uuid.test(body.visitor||''))await fetch(db+'/rest/v1/bv_attribution',{method:'POST',headers:{apikey:admin,Authorization:'Bearer '+admin,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates'},body:JSON.stringify({order_id:ord.id,day:new Date(Date.now()+19800000).toISOString().slice(0,10),visitor:body.visitor,device:body.device==='Mobile'?'Mobile':'Desktop',source:String(body.source||'Direct').slice(0,60)})}).catch(()=>{});
    if(ord.status==="paid")return response({paid:true,id:ord.id});
    requireValue(ord.status==="pending" || ord.status==="failed",409,"This payment session has ended.");
    const expiresAt=Date.parse(ord.created_at)+900000;
    requireValue(expiresAt>Date.now(),409,"This payment session has ended.");
    const site=env("BOOKIVO_SITE_URL").replace(/\/+$/,"");
    const existing=await cashfree("/orders/"+ord.id,undefined,undefined,true);
    if(existing && existing.order_status!=="ACTIVE"){
      const settled=await reconcile(ord.id);
      if(settled.status==="paid")return response({paid:true,id:ord.id});
      throw new Problem(409,"This payment session has ended.");
    }
    // BOOKIVO accepts resumes for 15 minutes. Allow for transit and clock skew at creation.
    const gatewayExpiry=new Date(Date.now()+16*60_000+19_800_000).toISOString().slice(0,19)+"+05:30";
    const cf=existing || await cashfree("/orders",{order_id:ord.id,order_expiry_time:gatewayExpiry,order_currency:"INR",order_amount:ord.amount/100,
      customer_details:{customer_id:user.id,customer_name:body.name.trim(),customer_email:user.email,customer_phone:body.phone || "0000000000"},
      order_meta:{return_url:site+"/thankyou.html?order_id="+ord.id,notify_url:db+"/functions/v1/bookivo-store/webhook"}},ord.id);
    requireValue(cf.order_id===ord.id && cf.payment_session_id,502,"Payment session unavailable.");
    return response({id:ord.id,session:cf.payment_session_id,mode:paymentMode(),expiresAt});
  } catch(error) {
    if(error instanceof Problem)return response({error:error.message},error.status);
    if(error instanceof SyntaxError)return response({error:"Invalid request."},400);
    console.error("BOOKIVO service error",error instanceof Error ? error.name : "unknown");
    return response({error:"Service temporarily unavailable."},503);
  }
});
