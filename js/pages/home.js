'use strict';
(function (w) {
  const B=w.Bookivo;
  async function init(){const root=document.getElementById('pageMain');root.insertAdjacentHTML('beforeend',`<div class="container"><section class="section"><div class="section-heading"><div><h2>Bestsellers</h2><p>Reader favourites from across the catalogue.</p></div><a href="bestsellers.html">View all</a></div><div class="book-grid" id="home-bestsellers">${B.Skeleton.grid(4)}</div></section><section class="section"><div class="section-heading"><div><h2>New releases</h2><p>Fresh additions to Bookivo.</p></div><a href="new-releases.html">View all</a></div><div class="book-grid" id="home-new">${B.Skeleton.grid(4)}</div></section><section class="section"><div class="section-heading"><div><h2>Browse by category</h2><p>Find a guide for what you want to explore.</p></div></div><div class="category-cards" id="home-categories"></div></section><section class="section"><div class="section-heading"><div><h2>Free resources</h2><p>Explore practical tools and book samples.</p></div></div><div class="resource-grid"><article class="resource-card resource-card--calculator"><div class="calculator-card-heading"><span class="eyebrow">Free interactive tool</span><span class="calculator-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M7 39h35M11 34l9-9 7 5 13-16"></path><path d="M32 14h8v8"></path></svg></span></div><h3>SIP &amp; Wealth Calculator</h3><p>Explore SIP and step-up SIP projections, then compare your assets and liabilities in a clear chart.</p><ul class="calculator-features"><li>SIP growth projection</li><li>Annual step-up planning</li><li>Assets vs liabilities graph</li></ul><button class="btn btn-shine" type="button" data-open-calculator>Use now</button></article><article class="resource-card"><span class="eyebrow">Free ebook</span><h3>Master Money</h3><p>Learn how money works and build a 30-day savings plan.</p><a class="btn btn-primary" href="master-money/">Get now</a></article></div></section><section class="section"><div class="section-heading"><div><h2>All ebooks</h2><p>A growing library of practical guides.</p></div><a href="books.html">Browse all</a></div><div class="book-grid" id="home-books">${B.Skeleton.grid(12)}</div></section><section class="section"><div class="section-heading"><div><h2>Why Bookivo</h2><p>Useful ideas, shared clearly and thoughtfully.</p></div></div><div class="why-grid"><article class="why-card"><h3>Practical by design</h3><p>Guides focus on useful concepts and simple next steps.</p></article><article class="why-card"><h3>Honest and educational</h3><p>Financial examples are illustrative, with clear limits on what the content can promise.</p></article><article class="why-card"><h3>Made for real life</h3><p>Browse self growth, financial education and self care in one place.</p></article></div></section><section class="section"><div class="section-heading"><div><h2>From readers</h2><p>Reviews from verified book buyers.</p></div></div><div class="review-list" id="home-reviews"></div></section><section class="section"><div class="section-heading"><div><h2>Questions before you start?</h2><p>Quick answers about the store and the catalogue.</p></div><a href="faq.html">See all FAQs</a></div><div class="accordion" id="home-faq"></div></section></div>`);
    const [books,categories,faq]=await Promise.all([B.Api.books.list(),B.Api.books.categories(),B.Api.config.getFaq()]);const psychology=books.find(b=>b.slug==='master-psychology');
    if(psychology)root.querySelector('[data-pick-price]').textContent=B.Format.rupees(psychology.price);
    // Paint local catalogue data immediately; review requests must not hold up book discovery.
    const grid=root.querySelector('#home-books'),phone=matchMedia('(max-width:760px)');
    let limit=6;
    const more=document.createElement('button');
    more.className='more-books';more.textContent='Load more';
    grid.after(more);
    more.onclick=()=>{limit+=10;renderShelves(books)};
    phone.onchange=()=>renderShelves(books);
    function renderShelves(items){
      root.querySelector('#home-bestsellers').innerHTML=B.BookCard.renderGrid(items.filter(b=>b.badges.includes('bestseller')).slice(0,4));
    root.querySelector('#home-new').innerHTML=B.BookCard.renderGrid(items.slice().sort((a,b)=>new Date(b.releasedAt)-new Date(a.releasedAt)).slice(0,4));
    grid.innerHTML=B.BookCard.renderGrid(phone.matches?items.slice(0,limit):items);more.hidden=!phone.matches||limit>=items.length;
    }
    renderShelves(books);
    root.querySelector('#home-categories').innerHTML='<a class="category-card all-books-category" href="books.html"><span class="eyebrow">Explore</span><h3>All Books</h3><p>Browse every practical ebook in the BOOKIVO library.</p></a>'+categories.map(c=>`<a class="category-card" href="category.html?slug=${c.slug}"><span class="eyebrow">Explore</span><h3>${B.Dom.escapeHTML(c.name)}</h3><p>${B.Dom.escapeHTML(c.description)}</p></a>`).join('');const short=['Explore the full ebook library.','Build habits and confidence.','Learn to manage your money.','Make daily life a little easier.'];
    root.querySelectorAll('#home-categories p').forEach((p,i)=>{
      const full=p.textContent,m=matchMedia('(max-width:760px)');
      const update=()=>p.textContent=m.matches?short[i]||full:full;
      m.addEventListener('change',update);update();
    });
    root.querySelector('#home-faq').innerHTML=faq.slice(0,4).map((x,i)=>B.Accordion.html({title:x.q,subtitle:x.a},i)).join('');root.querySelector('[data-open-calculator]').addEventListener('click',()=>{const target='Free calculater/index.html';w.location.href=target;});const reviewRows=await Promise.all(books.slice(0,14).map(async book=>{const reviews=await B.Api.reviews.list(book.id);book.ratingSummary=B.Rating.summary(reviews);return {book,reviews};}));
    if(reviewRows.some(row=>row.reviews.length))renderShelves(books);
    const featuredReviews=reviewRows.filter(x=>x.reviews.length).flatMap(x=>x.reviews.slice(0,2)).slice(0,4);root.querySelector('#home-reviews').innerHTML=featuredReviews.length?featuredReviews.map(r=>`<article class="review-card"><div>${B.Rating.html(r.rating)} <span class="verified-badge">Verified buyer</span></div><strong>${B.Dom.escapeHTML(r.title)}</strong><p>${B.Dom.escapeHTML(r.body)}</p><small>${B.Dom.escapeHTML(r.name)} · ${B.Dom.escapeHTML(r.date)}</small></article>`).join(''):'<div class="empty-state">No verified reviews yet.</div>';
    const currentUser=B.AuthStore.get();
    if(currentUser && await B.Api.pages.welcomeStatus().catch(()=>null)==='eligible') B.ScratchCard.show(currentUser);
  }
  B.PageHandlers.home=init;
})(window);



