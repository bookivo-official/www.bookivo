'use strict';
(function(){
 const cfg=window.BOOKIVO_SUPABASE_CONFIG; if(!cfg?.url||!cfg.publishableKey)throw Error('Missing public Bookivo Supabase configuration.');
 const client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{storageKey:'bookivo-partners-session',persistSession:true,autoRefreshToken:true}});
 const cp={cookbook:'cookbook-cover','book-2':'portrait-cover','book-3':'toolkit','book-4':'money','book-5':'yourself','book-6':'business','book-7':'250','book-8':'communication','book-9':'psychology','book-10':'learning','book-11':'marketing-and-sales','book-12':'ai'};
 const urls={cookbook:'the-cookbook-99-recipes/','book-2':'25-ai-prompts-for-cinematic-portraits/','book-3':'the-ai-toolkit/','book-4':'master-money/','book-5':'master-yourself/','book-6':'master-business/','book-7':'250-cinematic-portrait-prompts/','book-8':'master-communication/','book-9':'master-psychology/','book-10':'master-learning/','book-11':'master-marketing-and-sales/','book-12':'master-ai/'};
 const root=new URL('./',location.href),query=new URLSearchParams(location.search),IS_ADMIN=query.get('mode')==='admin',IS_BUYER=query.has('ref')||query.has('link')||query.has('r')||query.has('partner')||query.get('mode')==='buyer';
 const unwrap=({data,error})=>{if(error)throw Error(error.message||String(error));return data;};
 const rpc=async(name,args={})=>unwrap(await client.rpc(name,args));
 let user=null,pendingName='',pendingPhone='',catalog=null;
 async function loadCatalog(){const items=await rpc('bp_v2_catalog');catalog=items.map(b=>({...b,price:Number(b.price),eligible:!!b.eligible,cover:cp[b.id]?new URL('assets/'+cp[b.id]+'-300.webp',root).href:new URL(b.cover,'https://bookivo.in/').href,slug:urls[b.id]||'book.html?slug='+encodeURIComponent(b.slug)}));return catalog;}
 function decorate(p){if(!p)return null;const notices=[];if(p.count>=10)notices.push({text:'Ambassador unlocked — 40% on qualifying future sales.',created:Date.now()});for(const o of p.orders.slice(0,3))notices.push({text:'Order '+o.id.slice(0,8)+' · '+o.status+' · ₹'+o.earned.toFixed(2),created:o.created});for(const w of p.payouts.slice(0,4))notices.push({text:'Withdrawal '+w.id.slice(0,8)+' · '+w.status,created:w.updated||w.created});for(const t of (p.tickets||[]))if(t.reply)notices.unshift({text:'Bookivo replied: '+(t.subject||'Support request')+' — '+t.reply,created:t.replied||t.created,support:true});return {...p,notices};}
 async function loadPartner(){let s=unwrap(await client.auth.getSession());user=s.session?.user||null;if(!user)return null;let r=await rpc('bp_v2_portal',{action:'home',args:{}});return r.joined?decorate(r.partner):null;}
 function adminToken(){const token=sessionStorage.getItem('bv_admin');if(!token)throw Error('Admin sign-in required. Open the Affiliate section from the Bookivo admin console.');return token;}
 async function admin(action='overview',args={}){let r=await rpc('bp_v2_admin',{session_token:adminToken(),action,args});r.products=await loadCatalog();r.partners=r.partners.map(decorate);return r;}
 async function get(url){if(url==='/api/state'){let products=await loadCatalog();return {partner:IS_ADMIN||IS_BUYER?null:await loadPartner(),products};}if(url==='/api/admin')return admin();if(url.startsWith('/api/referral')){let q=new URL(url,location.origin).searchParams;let v=localStorage.getItem('bp_ref_visitor');if(!v){v=crypto.randomUUID();localStorage.setItem('bp_ref_visitor',v);}let r=await rpc('bp_v2_referral',{code:q.get('ref')||q.get('partner'),link:q.get('link')||q.get('r')||null,visitor:v});if(!r)throw Error('This referral is unavailable or has expired.');return {...r,products:(catalog||await loadCatalog()).filter(b=>b.eligible)};}throw Error('Unsupported operation');}
 async function act(action,x={}){
   let partner=null,extra={};
   if(action==='email-otp'){pendingName=String(x.name||'').trim();unwrap(await client.auth.signInWithOtp({email:x.email.trim().toLowerCase(),options:{shouldCreateUser:true}}));return {partner:null,products:catalog||await loadCatalog()};}
   if(action==='email-verify'){let e=unwrap(await client.auth.verifyOtp({email:x.email.trim().toLowerCase(),token:x.code,type:'email'}));user=e.user;let r=await rpc('bp_v2_portal',{action:'join',args:{terms:'v2',name:pendingName}});partner=decorate(r.partner);}
   else if(action==='join-existing'){let r=await rpc('bp_v2_portal',{action:'join',args:{terms:'v2',name:String(x.name||'').trim()}});partner=decorate(r.partner);}
   else if(action==='logout'){unwrap(await client.auth.signOut({scope:'local'}));user=null;}
   else if(action==='phone-otp'){let phone=String(x.phone||'').replace(/[\s-]/g,'');if(/^[6-9]\d{9}$/.test(phone))phone='+91'+phone;if(!/^\+[1-9]\d{9,14}$/.test(phone))throw Error('Enter a valid mobile number including country code.');pendingPhone=phone;unwrap(await client.auth.updateUser({phone}));partner=await loadPartner();}
   else if(action==='phone-verify'){if(!pendingPhone)throw Error('Request a new phone code.');unwrap(await client.auth.verifyOtp({phone:pendingPhone,token:x.code,type:'phone_change'}));let u=unwrap(await client.auth.getUser()).user;if(!u?.phone_confirmed_at||String(u.phone).replace(/\D/g,'')!==pendingPhone.replace(/\D/g,''))throw Error('Phone number is not yet confirmed.');partner=await loadPartner();}
   else if(action==='withdraw'){let key=x.requestId||crypto.randomUUID();let id=await rpc('bp_withdraw',{amount_rupees:Number(x.amount),method:x.method,upi:x.destination||'',request_id:key});partner=await loadPartner();extra.withdrawal={id};}
   else if(action.startsWith('admin-')){let map={'admin-boost':'boost','admin-revoke':'revoke','admin-payout':'payout','admin-order':'reverse','admin-product':'product','admin-ticket':'ticket'};let result=await admin(map[action],x);return {products:result.products,code:result.code};}
   else if(['link','edit-link','profile','boost','support'].includes(action)){let r=await rpc('bp_v2_portal',{action,args:x});partner=decorate(r.partner);extra.link=r.link;extra.ticket=r.ticket;}
   else throw Error('This action is not available on the real portal.');
   return {partner,products:catalog||await loadCatalog(),...extra};
 }
 function refUrl(p,l,b){let code=String(l?.code||p.code).toLowerCase(),slug=urls[l?.product||b?.id];return 'https://bookivo.in/'+(slug||'books/')+encodeURIComponent(code);}
 function buyUrl(b,code){let u=new URL(urls[b.id]||'book.html?slug='+encodeURIComponent(b.slug),location.hostname==='127.0.0.1'&&location.port==='8770'?'http://127.0.0.1:8771/':'https://bookivo.in/');u.searchParams.set('partner',code);return u.href;}
 function qrData(url){let q=window.qrcode(0,'M');q.addData(url);q.make();return q.createDataURL(5,3);}
 window.BP={get,act,refUrl,buyUrl,qrData,IS_ADMIN,IS_BUYER,getUser:()=>user};
})();
