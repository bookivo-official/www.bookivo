(function(B){
 B.ProductOffer={bind(book,anchor,price){
  if(!anchor||!price)return;
  const offers=(window.bookivoSettings?.offers||[]).filter(o=>o.show_product && o.code!=='PARTNER_PATTERN' && (!o.book_ids||o.book_ids.includes(book.id)));
  const ranked=offers.map(o=>({offer:o,result:B.Pricing.calculateOrder({items:[book],mode:'coupon',couponCode:o.code,nowIST:new Date()})})).filter(x=>x.result.discountTotal>0).sort((a,b)=>b.result.discountTotal-a.result.discountTotal);
  if(!ranked.length)return;const {offer}=ranked[0];
  const line=document.createElement('p');line.className='product-offer';
  const label=document.createElement('span');label.textContent='You have a coupon: '+offer.code+' ';const btn=document.createElement('button');btn.type='button';btn.textContent='APPLY NOW';line.append(label,btn);anchor.after(line);
  btn.onclick=async()=>{btn.disabled=true;try{const checked=await B.Api.coupons.validate(offer.code,[book]);if(!checked.valid){B.Toast.show(checked.message,'error');return;}const result=B.Pricing.calculateOrder({items:[book],mode:'coupon',couponCode:offer.code,nowIST:new Date()});sessionStorage.setItem('bv_selected_coupon',offer.code);price.replaceChildren();const total=document.createElement('strong');total.textContent=B.Format.rupees(result.total);const before=document.createElement('del');before.textContent=B.Format.rupees(book.price);price.append(total,' ',before);const sticky=document.querySelector('[data-sticky-buy] strong');if(sticky)sticky.textContent=B.Format.rupees(result.total);label.textContent=offer.code+' applied. Save '+B.Format.rupees(result.discountTotal)+' at checkout. ';btn.textContent='APPLIED';btn.disabled=true;const buy=document.querySelector('#buyNowBtn');if(buy)buy.textContent='Buy Now · '+B.Format.rupees(result.total);B.Toast.show('Coupon applied successfully.','success');}catch(e){B.Toast.show(e.message,'error');}finally{btn.disabled=btn.textContent==='APPLIED';}};
 }};
 const libraryURL=new URL('../vendor/pdf-lib.min.js',document.currentScript?.src || new URL('js/components/product-offer.js',location.href));
 let loading;
 function loadPDF(){
   if(window.PDFLib)return Promise.resolve(window.PDFLib);
   return loading ||= new Promise((resolve,reject)=>{
     const tag=document.createElement('script');
     tag.src=libraryURL.href;
     tag.onload=()=>resolve(window.PDFLib);
     tag.onerror=()=>{loading=null;reject(Error('PDF library unavailable'));};
     document.head.append(tag);
   });
 }
 B.Download = {
   serverOnly:book=>['book-2','book-7'].includes(book.id),
   warning(){
     let note=document.getElementById('online-only-notice');
     if(!note){
       note=document.createElement('div');
       note.id='online-only-notice';
       note.setAttribute('role','alert');
       note.style.cssText='position:fixed;bottom:12%;left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;padding:12px 18px;background:#b91c1c;color:white;border-radius:12px;z-index:2147483647;text-align:center';
       note.textContent='This book receives data from the server, so it cannot be downloaded.';
       document.body.append(note);
     }
     clearTimeout(this.timer);
     this.timer=setTimeout(()=>note.remove(),2000);
   },
   async linked(blob){
     const {PDFDocument,PDFName,PDFString}=await loadPDF();
     const doc=await PDFDocument.load(await blob.arrayBuffer(),{updateMetadata:false});
     const ctx=doc.context;
     const target='https://bookivo.in/master-series.html';
     for(const page of doc.getPages()){
       const {x,y,width,height}=page.getCropBox();
       let areas=[[x,y,x+width,y+height]];
       // Preserve existing navigation, external references and form fields.
       for(const ref of page.node.Annots()?.asArray()||[]){
         const obj=ctx.lookup(ref);
         if(!['/Link','/Widget'].includes(String(obj.get(PDFName.of('Subtype')))))continue;
         const rect=obj.lookup(PDFName.of('Rect'))?.asArray();
         if(rect?.length!==4)continue;
         const [l,b,r,t]=rect.map(n=>ctx.lookup(n).asNumber());
         areas=areas.flatMap(([a,c,d,e])=>{
           const u=Math.max(a,l),v=Math.max(c,b),w=Math.min(d,r),h=Math.min(e,t);
           if(u>=w||v>=h)return [[a,c,d,e]];
           return [[a,c,d,v],[a,h,d,e],[a,v,u,h],[w,v,d,h]].filter(([i,j,k,m])=>i<k&&j<m);
         });
       }
       for(const Rect of areas)page.node.addAnnot(ctx.register(ctx.obj({
         Type:'Annot',Subtype:'Link',Rect,Border:[0,0,0],H:'N',
         A:{S:'URI',URI:PDFString.of(target)}
       })));
     }
     return new Blob([await doc.save({updateFieldAppearances:false})],{type:'application/pdf'});
   },
   async pdf(book) {
     if(this.serverOnly(book))throw Error('Online reader only');
     if(book.id==='book-4'){
       const file=await fetch(new URL('master-money/book.pdf?v=premium39',document.baseURI));
       if(!file.ok)throw Error('Free PDF unavailable');
       return file.blob();
     }
     if(!B.AuthStore.get()){
       const access=B.Api.orders.guestAccess(book.id);
       if(!access)throw Error('Sign in with your checkout email.');
       const {url}=await B.Api.orders.action('guest-library',access);
       const file=await fetch(url,{cache:'no-store'});
       if(!file.ok)throw Error('PDF unavailable');
       return file.blob();
     }
     const bucket=B.supabase.storage.from('bookivo-private-books');
     const [entry]=await B.Api.orders.library(book.id);
     if(!entry?.book?.storage_prefix)throw Error('This book is not on your shelf.');
     return B.Api.orders.result(bucket.download(entry.book.storage_prefix+'/book.pdf'));
   },
   async start(book,button,source) {
     if(this.serverOnly(book))return this.warning();
     if(!B.AuthStore.get()&&!B.Api.orders.guestAccess()){ B.Api.orders.signIn(); return; }
     const label=button.textContent;
     button.disabled=true;
     button.textContent='Preparing download…';
     try {
       const url=URL.createObjectURL(await this.linked(source || await this.pdf(book)));
       const link=document.createElement('a');
       link.href=url;
       link.download=book.slug+'.pdf';
       document.body.append(link);
       link.click();
       link.remove();
       setTimeout(()=>URL.revokeObjectURL(url),60000);
     } catch {
       B.Toast.show('Download unavailable. Sign in with your purchase email and retry.','error');
     } finally {
       button.disabled=false;
       button.textContent=label;
     }
   }
 };
})(window.Bookivo);
