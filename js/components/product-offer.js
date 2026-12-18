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
 B.Download = {
   async pdf(book) {
     if(!B.AuthStore.get()){
       const access=B.Api.orders.guestAccess(book.id);
       if(!access)throw Error('Sign in with your checkout email.');
       const {url}=await B.Api.orders.action('guest-library',access);
       const file=await fetch(url,{cache:'no-store'});
       if(!file.ok)throw Error('PDF unavailable');
       return file.blob();
     }
     const bucket=B.supabase.storage.from('bookivo-private-books');
     return B.Api.orders.result(bucket.download(book.slug+'/book.pdf'));
   },
   async start(book,button) {
     if(!B.AuthStore.get()&&!B.Api.orders.guestAccess()){ B.Api.orders.signIn(); return; }
     const label=button.textContent;
     button.disabled=true;
     button.textContent='Preparing download…';
     try {
       const url=URL.createObjectURL(await this.pdf(book));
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
