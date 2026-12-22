'use strict';
(function(B){
  B.PageHandlers['master-series']=function(){
    const books=B.Pricing.seriesIds.map(id=>B.Data.books.find(book=>book.id===id));
    const goals=books.map(b=>b.description);
    const root=document.getElementById('pageMain');
    root.innerHTML=`<header class="ms-head"><small>BOOKIVO &nbsp; / &nbsp; COLLECTIONS</small>
      <h1>MASTER SERIES</h1>
      <p>Pick any three for ₹499 or less. Get all seven with free Hindi audio summaries for ₹777.</p>
      <a href="#msTotals" class="ms-jump"></a></header>
      <div class="ms-grid"><section><h2>Choose your ebooks</h2>
      ${books.map((b,i)=>`<label class="ms-line">
        <input type="checkbox" checked aria-label="${b.title.split(':')[0]}">
        <img src="${B.previewCover(b.cover)}" alt="">
        <span><strong>${b.title.split(':')[0]}</strong><span>${goals[i]}</span>
        <small>${b.pages} pages · Downloadable PDF</small>
        </span>
        <b>${b.mrp>b.price?'<del>₹'+b.mrp+'</del> ':''}₹${b.price}</b></label><div data-audio-for="${b.id}"><label hidden class="ms-extra"><input type="checkbox" value="${b.id.replace('book-','audio-')}"> Hindi audiobook <b>+&#8377;19</b></label></div>`).join('')}
      <p class="ms-note">Read online or download your PDFs from My Shelf after payment. Hindi audio summaries cost ₹19 each or come free with all seven ebooks.</p></section>
      <aside class="ms-bill"><h2>Order summary</h2><div aria-live="polite" id="msTotals"></div>
      <button class="btn btn-primary" id="msBuy"></button><small>Secure checkout with Cashfree</small></aside></div>
      <section class="bundle-info"><h2>All seven ebooks · ₹777</h2>
      <p>Includes seven free Hindi audio summaries, all seven <a href="https://master.bookivo.in/">online trackers</a> and a 30-minute video summary for each book when released. Videos are coming soon.</p></section>
      <p class="bundle-alert">Limited-time offer. Prices may change without notice.</p>`;
    const inputs=[...root.querySelectorAll('.ms-line input')],buy=root.querySelector('#msBuy'),totals=root.querySelector('#msTotals');

    const extras=[...root.querySelectorAll('.ms-extra input')];
    const audioIds=()=>extras.filter(el=>el.checked&&!el.disabled).map(el=>el.value);
    root.querySelectorAll('[data-audio-for]').forEach(host=>B.Audio.mount(host,host.dataset.audioFor).then(render));
    const selection=()=>books.filter((_,i)=>inputs[i].checked);
    function render(){
      const items=selection(),n=items.length,full=B.Pricing.fullSeries(items);
      const applied=full;
      const bundle=n===7 && full;
      root.querySelectorAll('[data-audio-for]').forEach((host,i)=>{
        const btn=host.querySelector('.bv-listen'),box=extras[i];
        if(!btn)return;
        box.disabled=bundle||!inputs[i].checked||!!btn.dataset.owned;
        if(!inputs[i].checked||btn.dataset.owned)box.checked=false;
        box.parentElement.hidden=box.disabled;
        btn.hidden=!box.disabled;
        if(btn.dataset.owned)return;
        btn.disabled=bundle;
        btn.querySelector('small').textContent=bundle?'30 min · Included with all seven':'30 min · MP3 · Separate purchase';
        btn.querySelector('strong').innerHTML=bundle?'<del>Buy ₹19</del> Free':'Buy ₹19';
      });
      const {subtotal,total:ebookTotal,discountTotal:saved}=B.Pricing.calculateOrder({items,mode:'coupon',couponCode:applied?'MASTER_SERIES':''});
      const count=audioIds().length,total=ebookTotal+count*19;
      const avg=value=>!n?'—':(value%n?'≈ ':'')+'₹'+Math.round(value/n);
      root.querySelector('.ms-jump').textContent=n+' selected · ₹'+total+(saved?' · Save ₹'+saved:'')+' · Review ↓';

      const row=(name,value)=>`<div class="ms-row"><span>${name}</span><b>${value}</b></div>`;
      totals.innerHTML=row(n+' of 7 selected','₹'+subtotal)+
        (full?`<div class="ms-code"><b>MASTER_SERIES</b> Applied</div>
        ${row('Series discount','−₹'+saved)}`:
        '<p>Pick three for up to ₹499 or all seven for ₹777.</p>')+
        (count?row(count+' audiobook'+(count===1?'':'s'),'+&#8377;'+count*19):'')+
        (bundle?row('7 Hindi audio summaries','<span class="audio-free">Free</span>'):'')+
        row('Average price per ebook',avg(ebookTotal))+row('Average saving per ebook',avg(saved))+
        `<div class="ms-pay">${saved?'<strong>You save ₹'+saved+' ('+Math.round(saved*100/subtotal)+'%)</strong>':''}<span>You pay</span><b>₹${total}</b></div>`;
      buy.disabled=!n;
      buy.textContent=n?'Buy now · ₹'+total:'Select an ebook';
    }
    root.addEventListener('change',()=>{render();});
    buy.onclick=async()=>{
      buy.disabled=true;inputs.forEach(el=>el.disabled=true);totals.inert=true;
      try{await B.Checkout.open(selection(),{series:true,audioIds:audioIds()});}
      finally{buy.disabled=false;inputs.forEach(el=>el.disabled=false);totals.inert=false;}
    };
    render();
  };
})(window.Bookivo);
