'use strict';
(function (w) {
  const D=w.Bookivo.Dom, F=w.Bookivo.Format;
  const previewKeys=new Set(['250','ai','business','communication','cookbook-cover','learning','marketing-and-sales','money','portrait-cover','psychology','toolkit','yourself']);
  function preview(src){
    const key=src.split('/').pop().split('.')[0];
    return previewKeys.has(key)?'images/previews/'+key+'-300.webp':src;
  }
  w.Bookivo.previewCover=preview;
  function upgrade(){
    if(navigator.connection?.saveData)return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        const img=entry.target;observer.unobserve(img);
        if(img.src.endsWith('-480.webp')){
          if(img.id==='mainImage' && img.clientWidth*devicePixelRatio>480)img.src=img.src.replace('-480.webp','-960.webp');
        }else if(img.clientWidth*devicePixelRatio>300)img.src=img.src.replace('-300.webp','-600.webp');
      }
    });
    function observe(){document.querySelectorAll('img[src$="-300.webp"],#mainImage[src$="-480.webp"]').forEach(img=>observer.observe(img))}
    new MutationObserver(observe).observe(document.body,{subtree:true,childList:true});observe();
  }
  if(document.readyState==='complete')upgrade();else w.addEventListener('load',upgrade,{once:true});
  function cover(book, priority=false) { if(book.cover)return `<img class="${/editions\/|cookbook-cover|portrait-cover/.test(book.cover)?'':'future-volume'}" src="${D.escapeHTML(preview(book.cover))}" alt="Cover of ${D.escapeHTML(book.title)}" loading="${priority?'eager':'lazy'}" fetchpriority="${priority?'high':'auto'}"  decoding="async">`; const c=book.category==='Financials'?'#17306e':book.category==='Self Care'?'#1a9be6':'#2f6bea'; return `<div class="generated-cover" style="--cover:${c}"><span>BOOKIVO</span><strong>${D.escapeHTML(book.title)}</strong><small>${D.escapeHTML(book.category)}</small></div>`; }
  function html(book) { const rating=book.ratingSummary||{average:0,count:0};const inCart=w.Bookivo.CartStore.has(book.id);const detailUrl=book.url || `book.html?slug=${encodeURIComponent(book.slug)}`;const badges=(book.badges||[]).map(b=>`<span class="badge">${D.escapeHTML(b==='new'?'New':'Bestseller')}</span>`).join('');const book1=book.id==='cookbook';const showMrp=book1||(book.mrp>book.price);return `<article class="book-card"><a class="book-card__cover" href="${detailUrl}">${cover(book)}${badges?`<span class="book-badges">${badges}</span>`:''}</a><div class="book-card__body"><a class="book-card__title" href="${detailUrl}">${D.escapeHTML(book.title)}</a><p class="book-card__author">by ${D.escapeHTML(book.author)}</p><div class="book-card__rating">${w.Bookivo.Rating.html(rating.average)} <span>${rating.count?`(${rating.count})`:'New'}</span></div><div class="book-card__price"><strong>${book.id==='book-4'?'Free':F.rupees(book.price)}</strong>${showMrp?`<del>${F.rupees(book.mrp)}</del><em class="${book1?'book1-offer':''}">${book1?'50% OFF':`${F.discount(book.price,book.mrp)}% off`}</em>`:''}</div>${document.body.dataset.page==='home'?'':book.id==='book-4'?'<button class="btn btn-primary" data-claim-money>Get this book for free</button>':`<button class="icon-button add-book" type="button" data-add-book="${D.escapeHTML(book.id)}" aria-label="${inCart?'In cart':'Add to cart'}: ${D.escapeHTML(book.title)}">${inCart?'In cart ✓':'＋ Add to cart'}</button>`}</div></article>`; }
  function skeleton(){return w.Bookivo.Skeleton.book();}
  function renderGrid(books){return (books||[]).map(html).join('');}
  w.Bookivo.BookCard={html,skeleton,renderGrid,cover};
  document.addEventListener('click',async e=>{const btn=e.target.closest('[data-add-book]');if(!btn)return;const id=btn.dataset.addBook;if(w.Bookivo.CartStore.has(id)){w.location.href='cart.html';return;}await w.Bookivo.Api.cart.add(id);w.Bookivo.Toast.show('Added to cart','success');w.Bookivo.Track.event('AddToCart',{content_ids:[id]});btn.textContent='In cart ✓';});
})(window);

