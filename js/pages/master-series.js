'use strict';
(function(B){
  B.PageHandlers['master-series']=function(){
    const books=B.Pricing.seriesIds.map(id=>B.Data.books.find(book=>book.id===id));
    const goals=['Turn a savings goal into a 30-day plan.','Build a routine that fits even your busiest days.','Test demand before spending on a business idea.'];
    const root=document.getElementById('pageMain');
    root.innerHTML=`<header class="ms-head"><small>BOOKIVO &nbsp; / &nbsp; COLLECTIONS</small>
      <h1>MASTER SERIES</h1>
      <p>You’re one click away from changing how you think, build habits and plan your future.</p>
      <a href="#msTotals" class="ms-jump"></a></header>
      <div class="ms-grid"><section><h2>Choose your ebooks</h2>
      ${books.map((b,i)=>`<label class="ms-line">
        <input type="checkbox" checked aria-label="${b.title.split(':')[0]}">
        <img src="${b.cover}" alt="">
        <span><strong>${b.title.split(':')[0]}</strong><span>${goals[i]}</span>
        <small>${b.pages} pages · Downloadable PDF</small>
        <em>30-min Hindi audio summary · ₹19 · Coming soon</em></span>
        <b>₹${b.price}</b></label>`).join('')}
      <p class="ms-note">Read online or download your PDFs from My Shelf after payment. Audio summaries are coming soon and won’t be charged today.</p></section>
      <aside class="ms-bill"><h2>Order summary</h2><div aria-live="polite" id="msTotals"></div>
      <button class="btn btn-primary" id="msBuy"></button><small>Secure checkout with Cashfree</small></aside></div>`;
    const help=document.querySelector('.floating-actions');
    if(help) root.append(help);
    const inputs=[...root.querySelectorAll('.ms-line input')],buy=root.querySelector('#msBuy'),totals=root.querySelector('#msTotals');
    let discount=true;
    const selection=()=>books.filter((_,i)=>inputs[i].checked);
    function render(){
      const items=selection(),n=items.length,full=B.Pricing.fullSeries(items);
      const applied=full && discount;
      const {subtotal,total,discountTotal:saved}=B.Pricing.calculateOrder({items,mode:'coupon',couponCode:applied?'MASTER_SERIES':''});
      const avg=value=>!n?'—':(value%n?'≈ ':'')+'₹'+Math.round(value/n);
      root.querySelector('.ms-jump').textContent=n+' selected · ₹'+total+(saved?' · Save ₹'+saved:'')+' · Review ↓';
      root.querySelectorAll('.ms-line em').forEach(el=>{
        el.textContent='30-min Hindi summary · '+(full?'Free with set':'₹19')+' · Coming soon';
      });
      const row=(name,value)=>`<div class="ms-row"><span>${name}</span><b>${value}</b></div>`;
      totals.innerHTML=row(n+' of 3 selected','₹'+subtotal)+
        (full?`<div class="ms-code"><b>MASTER_SERIES</b><button type="button">${applied?'Remove':'Apply'}</button></div>
        ${row('Series discount',applied?'−₹'+saved:'₹0')}
        <p>✓ All 3 Hindi summaries included free on release</p>`:
        `<p>Select all three for ₹149${subtotal>149?' and pay ₹'+(subtotal-149)+' less than this selection':''}.</p>`)+
        row('Average price per ebook',avg(total))+row('Average saving per ebook',avg(saved))+
        `<div class="ms-pay">${saved?'<strong>You save ₹'+saved+' ('+Math.round(saved*100/subtotal)+'%)</strong>':''}<span>You pay</span><b>₹${total}</b></div>`;
      buy.disabled=!n;
      buy.textContent=n?'Buy now · ₹'+total:'Select an ebook';
    }
    root.addEventListener('change',()=>{discount=true;render();});
    totals.addEventListener('click',e=>{
      if(!e.target.closest('button'))return;
      discount=!discount;render();totals.querySelector('button').focus({preventScroll:true});
    });
    buy.onclick=async()=>{
      buy.disabled=true;inputs.forEach(el=>el.disabled=true);totals.inert=true;
      try{await B.Checkout.open(selection(),{series:true,discount});}
      finally{buy.disabled=false;inputs.forEach(el=>el.disabled=false);totals.inert=false;}
    };
    render();
  };
})(window.Bookivo);
