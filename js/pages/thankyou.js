'use strict';
(function (w) {
  const B=w.Bookivo;let attempts=0,timer;
  async function init(){const root=document.getElementById('pageMain');root.innerHTML=`<section class="thankyou-state" data-state="loading"><h1>Confirming your order…</h1><p>Please wait while we check the order status.</p></section><section class="thankyou-state" data-state="success" hidden></section><section class="thankyou-state" data-state="failed" hidden><h1>Payment could not be completed</h1><p>You can return to your cart and try again.</p><a class="btn btn-primary" href="cart.html">Return to cart</a><button class="btn btn-secondary" data-thanks-contact>Contact support</button></section><section class="thankyou-state" data-state="pending" hidden><h1>Payment processing</h1><p>Your payment has not been confirmed yet.</p><button class="btn btn-primary" data-check-again>Check Again</button><a href="contact.html">Contact support</a></section>`;const id=B.Dom.params().get('order_id');function show(state){root.querySelectorAll('[data-state]').forEach(el=>el.hidden=el.dataset.state!==state);}async function check(){if(!id){show('failed');return;}show('loading');attempts++;try{const order=await B.Api.orders.getStatus(id);if(!order){show('failed');return;}if(order.status==='paid'){await success(order);return;}if(['failed','cancelled','expired'].includes(order.status)){if(order.status!=='failed')sessionStorage.removeItem('bv_checkout');show('failed');return;}if(attempts>=20){show('pending');return;}show('loading');timer=setTimeout(check,3000);}catch(_){if(attempts>=20)show('pending');else timer=setTimeout(check,3000);}}
    async function success(order){const user=B.AuthStore.get();const items=order.items||[];const amount=order.pricing?order.pricing.total:items.reduce((s,x)=>s+x.price,0);const successPanel=root.querySelector('[data-state="success"]');
      successPanel.innerHTML='<h1>Your books are on My Shelf</h1><p>Payment confirmed · '+B.Format.rupees(amount)+'</p><p>Order '+B.Dom.escapeHTML(order.orderId)+'</p><a class="btn btn-primary" href="my-books.html">Open My Shelf</a>';
      const books=(await Promise.all(items.map(i=>B.Api.books.get(i.id)))).filter(Boolean);
      if(order.guest && books.some(b=>b.pdf||b.audio)){
        sessionStorage.setItem('bv_pdf_order',order.orderId);
        successPanel.querySelector('p').append(' · Open your purchases here. For access later, sign in with your checkout email.');
      }else if(order.guest)successPanel.querySelector('p').append(' · Sign in with your checkout email to read.');
      for(const book of books){
        const row=document.createElement('article');
        row.className='paid-book';
        row.innerHTML='<img alt=""><strong></strong><a class="btn btn-primary">View your book</a>';
        row.querySelector('img').src=book.cover;
        row.querySelector('strong').textContent=book.title.split(':')[0];
        row.querySelector('a').href='read.html?book='+encodeURIComponent(book.id);
        if(book.audio)row.querySelector('a').textContent='Listen now';
        else if(book.pdf || B.Download.serverOnly(book)){
          const button=document.createElement('button');
          button.className='btn btn-secondary';
          button.textContent='Download your ebook';
          button.onclick=()=>B.Download.start(book,button);
          row.append(button);
        }
        successPanel.append(row);
      }
      sessionStorage.removeItem('bv_checkout');
      sessionStorage.setItem('bv_shelf_arrivals',JSON.stringify(items.map(i=>i.id)));
      show('success');if(!B.Storage.read('purchase_tracked_'+order.orderId,false)){B.Track.event('Purchase',{value:amount,currency:'INR',order_id:order.orderId});B.Storage.write('purchase_tracked_'+order.orderId,true);}for(const item of items) await B.Api.cart.remove(item.id);B.Confetti.fire();}
    root.querySelector('[data-check-again]').onclick=()=>{clearTimeout(timer);attempts=0;check();};root.querySelector('[data-thanks-contact]').onclick=()=>B.Contact.open();await check();
  }
  B.PageHandlers.thankyou=init;
})(window);

