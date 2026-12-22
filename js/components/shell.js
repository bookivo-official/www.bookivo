'use strict';
(function (w) {
  const D = w.Bookivo.Dom;
  let previousBalance = null;

  function logoHTML() {
    return `<a class="brand" href="index.html" aria-label="Bookivo home"><img src="images/brand-small.webp" width="48" height="48" alt=""><span>BOOKIVO</span></a>`;
  }

  function announcement() {
    return `<div class="announcement" id="announcement"><span data-announcement-text>${D.escapeHTML(window.bookivoSettings?.banner || '🔥 KNOWLEDGE THAT MOVES YOU FORWARD — EXPLORE BOOKIVO! 🔥')}</span></div>`;
  }

  function header() {
    return `<header class="site-header" id="siteHeader"><div class="header-inner"><button class="menu-button icon-button" type="button" data-menu-open aria-label="Open more options" aria-controls="menuDrawer" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"></path></svg></button>${logoHTML()}<form class="header-search" data-header-search role="search"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7.2"></circle><path d="m16.2 16.2 4.3 4.3"></path></svg><input name="q" type="search" placeholder="Search books..." aria-label="Search books"><button type="button" data-header-search-clear aria-label="Clear search">×</button></form><button class="mobile-search icon-button" type="button" data-search-open aria-label="Search">⌕</button><a class="pages-chip" href="pages.html"><img src="images/bookivo-bits.png" alt="" width="26" height="26"><span>Bookivo Bits <b data-pages-balance>0</b></span></a><a class="header-cart" href="cart.html" aria-label="Cart, 0 items"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg><span class="cart-badge" data-cart-badge hidden>0</span></a><a class="header-account icon-button" href="account.html" aria-label="My account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path></svg></a></div></header>`;
  }

  document.addEventListener('click', event => {
    const clear = event.target.closest('[data-header-search-clear]');
    if (!clear) return;
    const input = clear.closest('form').elements.q;
    input.value = '';
    input.focus();
  });

  function nav() {
    return `<nav class="secondary-nav" aria-label="Main navigation"><div class="secondary-nav__inner"><a href="index.html" data-nav-home>Home</a><button type="button" data-category-open aria-controls="categoryDrawer" aria-expanded="false">All categories</button><a href="new-releases.html">New Releases</a><a href="bestsellers.html">Bestsellers</a><a href="category.html?slug=self-growth">Self Growth</a><a href="category.html?slug=financials">Financials</a><a href="category.html?slug=self-care">Self Care</a><a href="books.html">More</a></div></nav>`;
  }

  function seriesBanner(){
    if(document.body.dataset.page==='master-series')return '';
    const covers=['yourself','communication','business'].map(name=>`<img loading="lazy" decoding="async" src="images/previews/${name}-300.webp" alt="Master ${name}">`).join('');
    return `<a class="ms-banner" href="master-series.html">
      <div class="ms-stack">${covers}</div>
      <div class="ms-copy"><small>BOOKIVO COLLECTION &nbsp; / &nbsp; 07 EBOOKS</small>
      <h2>Master Series</h2><p>Pick any three for ₹499 or less. Get all seven with online trackers.</p>
      <ul>${['Premium PDF editions','Lifetime access','Practical worksheets','30-day action plan','Progress tracker','7 included video summaries (coming soon)'].map(x=>'<li>'+x+'</li>').join('')}</ul>
      <div class="ms-deal"><b>Get all 7 for ₹777 &nbsp; →</b><span><s>₹1,493</s> &nbsp; Save ₹794 (53%)</span></div></div>
    </a>`;
  }
  function footer(content) {
    const social = content.social || {};
    return `<footer class="site-footer"><div class="footer-grid"><div><a class="footer-brand" href="index.html"><img src="images/brand-small.webp" alt="" width="46" height="46"><span>BOOKIVO</span></a><p>Practical ebooks for everyday life, learning and growth.</p><p>By ${D.escapeHTML(w.Bookivo.config.author)}</p></div><div><h3>Help</h3><a href="faq.html">FAQ</a><a href="contact.html">Contact</a></div><div><h3>Policies</h3><a href="terms.html">Terms</a><a href="privacy.html">Privacy</a><a href="refund-policy.html">Refund policy</a></div><div><h3>Explore</h3><a href="new-releases.html">New releases</a><a href="bestsellers.html">Bestsellers</a><a href="books.html">All ebooks</a></div></div><a class="footer-author" href="https://www.instagram.com/the_samsonpaul/" target="_blank" rel="noopener noreferrer"><img src="assets/auther.png" alt=""><span><strong>the_samsonpaul</strong><span class="short-bio">I write practical guides for everyday life, from money to better habits.</span><small>BOOKIVO creates thoughtful, beautifully crafted ebooks that turn practical knowledge into skills you can use in everyday life.</small></span></a><section class="social-strip" id="bookivo-channels" aria-label="Social media"><strong>GET EXCLUSIVE OFFERS &amp; COUPONS</strong><div class="social-icons"><a href="${D.escapeHTML(social.youtube || '#')}" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12s0-3.2-.4-4.7a2.8 2.8 0 0 0-2-2C17.8 4.8 12 4.8 12 4.8s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2C2 8.8 2 12 2 12s0 3.2.4 4.7a2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2C22 15.2 22 12 22 12Z"></path><path d="m10 8.8 5.2 3.2-5.2 3.2z"></path></svg></a><a href="${D.escapeHTML(social.instagram || '#')}" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="18" cy="6" r=".8" class="social-fill"></circle></svg></a><a href="${D.escapeHTML(social.telegram || '#')}" target="_blank" rel="noopener noreferrer" aria-label="Telegram"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21.5 3.5-3.3 17-6.7-5-3.4 3.2.5-5.2 10-8.7-12.4 7.6-4.8-1.6 20.1-7.3Z"></path></svg></a><a href="${D.escapeHTML(social.x || '#')}" target="_blank" rel="noopener noreferrer" aria-label="X"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h4.7l11.3 18h-4.7L4 3Zm0 18 6.8-7.5m2.5-3L20 3"></path></svg></a><a href="${D.escapeHTML(social.whatsapp || '#')}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.7a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.4-4.9a8.4 8.4 0 1 1 16.1-3.9Z"></path><path d="M8.4 7.8c.3-.5.7-.5 1-.5l.8.1.8 1.8-.7 1c.7 1.4 1.7 2.2 3.1 2.8l.9-.9 1.9.9v.8c-.1.8-.9 1.5-1.8 1.6-1.5.2-3.5-.8-5.1-2.2-1.7-1.6-2.5-3.4-2.3-4.5.1-.4.4-.7.7-.9Z"></path></svg></a></div></section><div class="footer-bottom"><span>© Bookivo · Made in India</span><span>Secure payments powered by Cashfree</span></div></footer>`;
  }

  function floating(categories) {
    return `<div class="floating-actions"><button class="contact-fab" type="button" data-contact-open><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5h18v13H3z"></path><path d="m3 6.5 9 6.2 9-6.2"></path></svg><span>Contact Us</span></button></div>
    <div class="modal-backdrop search-modal" id="searchPanel" hidden aria-hidden="true"><div class="modal-card search-card" role="dialog" aria-modal="true" aria-label="Search Bookivo"><button class="modal-close" data-search-close aria-label="Close">×</button><form class="search-modal-form" role="search"><div class="search-pill"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7.2"></circle><path d="m16.2 16.2 4.3 4.3"></path></svg><input type="search" placeholder="Search recipes, cookbook, meals..." aria-label="Search all ebooks" autofocus><button type="button" data-search-close aria-label="Close search">×</button></div></form><div class="search-chips"><button data-search-chip="money">Money</button><button data-search-chip="habits">Habits</button><button data-search-chip="cooking">Cooking</button></div><div data-search-results><p class="search-hint">Search titles, authors, categories or topics.</p></div><a data-search-view href="books.html">View all results</a></div></div>
    <div class="drawer-backdrop menu-backdrop" id="menuDrawer" hidden aria-hidden="true"><aside class="drawer menu-drawer" role="dialog" aria-modal="true" aria-label="BOOKIVO menu"><div class="sidebar-header"><a class="sidebar-brand" href="index.html"><img src="images/brand-small.webp" alt="" width="36" height="36"><span>BOOKIVO</span></a><button class="sidebar-close" type="button" data-drawer-close="menuDrawer" aria-label="Close menu">×</button></div><a class="profile-card" href="login.html" data-profile-link><span class="sidebar-icon profile-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path></svg></span><span class="profile-copy"><strong data-sidebar-user>Hello, Guest 👋</strong><small>View and manage your profile</small></span><span class="sidebar-chevron" aria-hidden="true">›</span><span class="profile-balance"><span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="5"></circle><circle cx="16" cy="16" r="5"></circle><path d="M8 5v6M5 8h6M16 13v6m-3-3h6"></path></svg> BOOKIVO BITS BALANCE</span><b><span data-sidebar-bits>0</span> BITS</b></span></a><nav class="sidebar-links" aria-label="Account and help"><a href="books.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h4v16H3zM9 4h4v16H9zM15 5l4-1 3 15-4 1z"/></svg></span><span><strong>All books</strong><small>Browse the complete catalogue</small></span><span class="sidebar-chevron">›</span></a><a href="my-books.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5c3.4-1.4 6.4-.8 9 1.5v13c-2.6-2.3-5.6-2.9-9-1.5zM21 5.5c-3.4-1.4-6.4-.8-9 1.5v13c2.6-2.3 5.6-2.9 9-1.5z"></path></svg></span><span><strong>My Shelf</strong><small>Your personal digital library</small></span><span class="sidebar-chevron">›</span></a><a href="orders.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2M8 12h8"></path></svg></span><span><strong>Order History</strong><small>View your past orders and downloads</small></span><span class="sidebar-chevron">›</span></a><a href="pages.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8" cy="7" rx="5" ry="2.5"></ellipse><path d="M3 7v5c0 1.4 2.2 2.5 5 2.5 1.2 0 2.3-.2 3.2-.6M3 9.5C3 11 5.2 12 8 12c1.2 0 2.3-.2 3.2-.6"></path><ellipse cx="16" cy="14" rx="5" ry="2.5"></ellipse><path d="M11 14v5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-5m-10 2.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5"></path></svg></span><span><strong>My BOOKIVO Bits</strong><small>Earn, redeem and check your Bits balance</small></span><span class="sidebar-chevron">›</span></a><a href="coupons.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 0 0 4v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 0 0-4V6Z"></path><path d="M14 7v2m0 3v2m0 3v1"></path></svg></span><span><strong>Coupons</strong><small>View and apply your available coupons</small></span><span class="sidebar-chevron">›</span></a><div class="sidebar-section-title">HELP &amp; INFORMATION</div><button type="button" class="sidebar-link-button" data-chat-open data-menu-close-on-open><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-2l-3 3-3-3H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3Z"></path><circle cx="9" cy="12.5" r=".8"></circle><circle cx="12" cy="12.5" r=".8"></circle><circle cx="15" cy="12.5" r=".8"></circle><path d="M8 4h8"></path></svg></span><span><strong>Help &amp; Support</strong><small>Get instant help from our AI assistant</small></span><span class="sidebar-chevron">›</span></button><button type="button" class="sidebar-link-button" data-contact-open data-menu-close-on-open><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m4 7 8 6 8-6"></path></svg></span><span><strong>Contact Us</strong><small>Reach out to our team anytime</small></span><span class="sidebar-chevron">›</span></button><a href="faq.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.3 1.4-2 1.6-2 3.4M12 17.4h.01"></path></svg></span><span><strong>FAQs</strong><small>Find answers to common questions</small></span><span class="sidebar-chevron">›</span></a><a href="privacy.html"><span class="sidebar-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z"></path><path d="m8.5 12 2.2 2.2 4.8-5"></path></svg></span><span><strong>Privacy Policy</strong><small>Read our privacy and data policy</small></span><span class="sidebar-chevron">›</span></a><a href="about.html"><span class="sidebar-icon sidebar-brand-icon"><img src="images/brand-small.webp" alt="" width="24" height="24"></span><span><strong>About BOOKIVO</strong><small>Learn more about our mission and store</small></span><span class="sidebar-chevron">›</span></a></nav><button class="sidebar-signout" type="button" data-signout-open hidden><span class="sidebar-signout-icon">↪</span>Sign Out</button></aside></div>
    <div class="drawer-backdrop category-backdrop" id="categoryDrawer" hidden aria-hidden="true"><aside class="drawer category-dialog" role="dialog" aria-modal="true" aria-label="Browse categories"><button class="modal-close" data-drawer-close="categoryDrawer" aria-label="Close categories">×</button><h2>Browse categories</h2><a class="all-books-option" href="books.html"><b>All Books</b><small>Browse every ebook in the BOOKIVO library.</small></a>${categories.map(c => `<a href="category.html?slug=${D.escapeHTML(c.slug)}"><b>${D.escapeHTML(c.name)}</b><small>${D.escapeHTML(c.description)}</small></a>`).join('')}</aside></div>
    <div class="modal-backdrop signout-backdrop" id="signoutConfirm" hidden aria-hidden="true"><div class="modal-card signout-card" role="dialog" aria-modal="true" aria-labelledby="signoutTitle"><button class="modal-close" type="button" data-modal-close aria-label="Close sign out confirmation">×</button><div class="signout-emblem" aria-hidden="true">↪</div><h2 id="signoutTitle">Are you sure you want to sign out?</h2><p>You will be signed out of your BOOKIVO account.</p><div class="signout-actions"><button class="signout-cancel" type="button" data-modal-close>Cancel</button><button class="signout-confirm" type="button" data-signout-confirm>Yes, Sign Out</button></div></div></div>
    <div class="modal-backdrop" id="contactModal" hidden aria-hidden="true"><div class="modal-card bookivo-block contact-card" role="dialog" aria-modal="true" aria-labelledby="contactModalTitle"><button class="modal-close" data-modal-close aria-label="Close">×</button><form data-contact-form novalidate><div class="issue-left"><h2 id="contactModalTitle">Facing an issue?</h2><p class="contact-subtitle">We’re sorry you’re having trouble. Tell us what happened and we’ll help you resolve it as soon as possible.</p><label>Full Name<input name="name" autocomplete="name" required maxlength="100" placeholder="e.g. Rahul Sharma"></label><label>Email Address<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label><label>Issue category<select name="topic" required><option value="">Select a category</option><option>Creating Account</option><option>Bookivo Web Features</option><option>Coupons & Bits</option><option>Payment Issue</option><option>Others</option></select></label><button type="button" class="btn issue-replies">Support replies</button></div>
<div class="issue-right">
<div class="upload-head"><strong>Add images <small>(optional)</small></strong><span hidden data-file-hint>JPG, JPEG or PNG only. Under 5 MB each.</span></div>
<input hidden id="supportFiles" type="file" accept=".jpg,.jpeg,.png" multiple><div class="issue-files"></div><small>Up to 2 images. Stored for 30 days.</small>
<label class="issue-body">Message<textarea name="message" required maxlength="1000" rows="4" placeholder="How can we help?"></textarea></label><p class="form-message" data-contact-message aria-live="polite"></p><button class="btn btn-shine contact-submit" type="submit">Send message</button></div></form></div></div>
    <div class="modal-backdrop" id="checkoutModal" hidden aria-hidden="true"><div class="modal-card bookivo-block checkout-card" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle"><button class="modal-close" data-modal-close aria-label="Close">×</button><div data-checkout-form-wrap><h2 id="checkoutTitle">Complete your purchase</h2><p data-checkout-subtitle></p><details class="checkout-list" data-checkout-items hidden><summary>View items</summary><ul></ul></details><form data-checkout-form><label>Full Name<input name="name" autocomplete="name" required placeholder="e.g. Rahul Sharma"></label><label>Email address<input name="email" type="email" required readonly></label><button id="guestVerify" type="button" class="btn btn-secondary" hidden>Verify email</button><div id="guestCodeRow" hidden><label>Four-digit checkout code<input name="guestCode" autocomplete="one-time-code" inputmode="numeric" maxlength="4"></label><button id="guestConfirm" type="button" class="btn btn-secondary">Confirm code</button></div><label><span>Phone number <small>· Optional</small></span><input type="tel" name="phone" inputmode="numeric" maxlength="10" autocomplete="tel" placeholder="10-digit mobile number"></label><div data-audio-options hidden></div><div class="checkout-discount-links"><button type="button" data-select-discount="pages" aria-pressed="false">Use Bookivo Bits</button><button type="button" data-select-discount="coupon" aria-pressed="false">I have a coupon code</button></div><p class="discount-message" data-discount-message></p><button type="button" class="text-button" data-remove-auto hidden>Remove auto-applied code</button><div class="coupon-row" hidden><label>Coupon code<input name="coupon" placeholder="ENTER COUPON CODE" maxlength="32"></label><button type="button" class="btn btn-dark" data-apply-coupon>Apply</button></div><label class="pages-input" hidden><span class="bits-header">Bookivo Bits to use <span>Balance <b data-checkout-balance>0</b></span></span><input name="pages" type="number" min="0" step="1" value="0"></label><p class="pages-explainer" data-pages-explainer></p><div class="checkout-sticky"><div class="checkout-totals"><div class="checkout-detail-total"><span>Subtotal</span><strong data-subtotal></strong></div><div class="checkout-detail-total"><span data-discount-label>Discount</span><strong data-discount-total>−₹0</strong></div><div class="checkout-grand"><span>Total</span><strong data-grand-total></strong></div></div><p class="form-message" data-checkout-error aria-live="polite"></p><button class="btn btn-shine checkout-submit" type="submit" disabled>BUY NOW</button><p class="trust-line">🔒 Secure payment powered by Cashfree</p></div></form></div></div></div><div class="modal-backdrop lightbox-backdrop" id="bookivo-lightbox" hidden aria-hidden="true"><div class="lightbox-dialog" role="dialog" aria-modal="true" aria-label="Book image"><button class="modal-close" data-modal-close>×</button><button data-prev aria-label="Previous image">‹</button><img alt="Book preview"><button data-next aria-label="Next image">›</button></div></div>`;
  }

  function syncHeader() {
    const user = w.Bookivo.AuthStore.get();
    const profile = D.$('[data-profile-link]');
    const profileName = D.$('[data-sidebar-user]');
    if (profile) profile.href = user ? 'account.html' : 'login.html';
    if (profileName) profileName.textContent = `Hello, ${user ? String(user.name || user.email || 'Reader').split(' ')[0] : 'Guest'} 👋`;
    const logout = D.$('[data-signout-open]');
    if (logout) logout.hidden = !user;
    const balance = w.Bookivo.PagesStore.get();
    const counters = D.$$('[data-pages-balance], [data-sidebar-bits]');
    if (previousBalance !== null && balance > previousBalance) {
      const start = previousBalance, begin = performance.now();
      const tick = now => { const progress = Math.min(1, (now - begin) / 550); counters.forEach(e => e.textContent = String(Math.round(start + (balance - start) * progress))); if (progress < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const chip = D.$('.pages-chip');
      if (chip) { chip.classList.add('is-bounce'); setTimeout(() => chip.classList.remove('is-bounce'), 650); }
    } else counters.forEach(e => e.textContent = String(balance));
    previousBalance = balance;
    const count = w.Bookivo.CartStore.count();
    D.$$('[data-cart-badge]').forEach(e => { e.textContent = String(count); e.hidden = !count; });
    D.$$('.header-cart').forEach(e => e.setAttribute('aria-label', `Cart, ${count} ${count === 1 ? 'item' : 'items'}`));
  }

  async function init() {
    const landing = document.body.dataset.page === 'lp';
    const [content, categories] = await Promise.all([w.Bookivo.Api.config.getContent(), w.Bookivo.Api.books.categories()]);
    if (D.$('#shell-announcement')) D.$('#shell-announcement').innerHTML = announcement();
    const banner = D.$('[data-announcement-text]');
    if (banner) {
      const bar=banner.parentElement;
      function measure(){
        const overflow=banner.scrollWidth>bar.clientWidth-24;
        bar.style.setProperty('--travel',((bar.clientWidth+banner.scrollWidth)/52)+'s');
        bar.classList.toggle('scroll-news',overflow);
      }
      new ResizeObserver(measure).observe(bar);
      new MutationObserver(measure).observe(banner,{childList:true,characterData:true,subtree:true});
      document.fonts.ready.then(measure);
    }
    if (D.$('#shell-header') && !D.$('#shell-header').firstElementChild) D.$('#shell-header').innerHTML = header();
    if (D.$('#shell-nav') && !D.$('#shell-nav').firstElementChild) D.$('#shell-nav').innerHTML = nav();
    if (D.$('#shell-footer')) D.$('#shell-footer').innerHTML = seriesBanner() + footer(content);
    const floatingRoot = D.$('#shell-floating');
    if (floatingRoot) {
      const markup = floating(categories);
      if (landing) {
        const start = markup.indexOf('<div class="modal-backdrop" id="checkoutModal"');
        const end = markup.indexOf('<div class="modal-backdrop lightbox-backdrop"');
        floatingRoot.innerHTML = start >= 0 ? markup.slice(start, end > start ? end : undefined) : '';
      } else floatingRoot.innerHTML = markup;
    }
    const menuToggle = D.$('[data-menu-open]');
    const categoryToggle = D.$('[data-category-open]');
    const closeDrawer = id => {
      w.Bookivo.Drawer.close(id);
      const toggle = id === 'menuDrawer' ? menuToggle : categoryToggle;
      toggle?.setAttribute('aria-expanded', 'false');
    };
    menuToggle?.addEventListener('click', () => { w.Bookivo.Drawer.open('menuDrawer'); menuToggle.setAttribute('aria-expanded', 'true'); });
    categoryToggle?.addEventListener('click', () => { w.Bookivo.Drawer.open('categoryDrawer'); categoryToggle.setAttribute('aria-expanded', 'true'); });
    D.$$('[data-drawer-close]').forEach(button => button.addEventListener('click', () => closeDrawer(button.dataset.drawerClose)));
    D.$$('.drawer-backdrop').forEach(element => element.addEventListener('click', event => { if (event.target === element) closeDrawer(element.id); }));
    D.$$('[data-menu-close-on-open]').forEach(button => button.addEventListener('click', () => closeDrawer('menuDrawer')));
    D.$('[data-signout-open]')?.addEventListener('click', () => { closeDrawer('menuDrawer'); w.Bookivo.Modal.open('signoutConfirm'); });
    D.$('[data-signout-confirm]')?.addEventListener('click', async () => { const button = D.$('[data-signout-confirm]'); button.disabled = true; button.textContent = 'Signing out…'; try { await w.Bookivo.Api.auth.logout(); w.Bookivo.Modal.close('signoutConfirm'); w.location.href = 'index.html'; } catch (_) { button.disabled = false; button.textContent = 'Yes, Sign Out'; w.Bookivo.Toast.show('Could not sign out. Please try again.', 'error'); } });
    D.$('[data-header-search]')?.addEventListener('submit', event => { event.preventDefault(); w.location.href = 'books.html?q=' + encodeURIComponent(event.currentTarget.q.value.trim()); });
    if (w.Bookivo.Search) w.Bookivo.Search.init();
    const page = document.body.dataset.page;
    if (page === 'home') D.$('[data-nav-home]')?.setAttribute('aria-current', 'page');
    const activeHref = page === 'new-releases' ? 'new-releases.html' : page === 'bestsellers' ? 'bestsellers.html' : '';
    const categorySlug = new URLSearchParams(w.location.search).get('slug');
    D.$$('.secondary-nav__inner a').forEach(link => { const href=link.getAttribute('href');if((activeHref&&href===activeHref)||(page==='category'&&categorySlug&&href===`category.html?slug=${categorySlug}`))link.setAttribute('aria-current','page'); });
    syncHeader();
    w.Bookivo.AuthStore.subscribe(syncHeader);
    w.Bookivo.CartStore.subscribe(syncHeader);
    w.Bookivo.PagesStore.subscribe(syncHeader);
    window.addEventListener('scroll', () => D.$('#siteHeader')?.classList.toggle('is-compact', window.scrollY > 24), { passive: true });
  }

  w.Bookivo.Shell = { init, logoHTML, refresh: syncHeader };
})(window);

(function(B){
  B.requireLogin=function(claim=false,next=location.pathname+location.search){
    if(document.querySelector('#guestGate'))return;
    const dialog=document.createElement('dialog');
    dialog.id='guestGate';
    dialog.setAttribute('aria-labelledby','guestTitle');
    dialog.innerHTML=`<button aria-label="Close" class="gate-close">×</button>
      <svg viewBox="0 0 24 24" width="62" height="62" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 4h10v16H10M3 12h12m-5-5 5 5-5 5"/></svg>
      <h2 id="guestTitle">Sign in</h2><p>You’re not signed in yet. Log in or create an account to ${claim?'claim Master Money for free':'access this page'}.</p>
      <div><a class="btn btn-primary" href="login.html">Log in</a><a class="btn btn-secondary" href="signup.html">Sign up</a></div>`;
    document.body.append(dialog);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.querySelectorAll('a').forEach(a=>a.onclick=()=>sessionStorage.setItem('bv_after_signin',next));
    dialog.showModal();
  };
  B.claimMoney=async function(button){
    if(!B.AuthStore.get())return B.requireLogin(true,new URL('master-money/',document.baseURI).pathname);
    button.disabled=true;
    try{
      await B.Api.orders.result(B.supabase.rpc('bv_claim_money'));
      location.assign(new URL('my-books.html',document.baseURI));
    }catch{B.Toast.show('Could not add Master Money. Please sign in again and retry.','error');}
    finally{button.disabled=false;}
  };
  document.addEventListener('click',e=>{
    const claim=e.target.closest('[data-claim-money]');
    if(claim){e.preventDefault();e.stopImmediatePropagation();B.claimMoney(claim);return;}
    const a=e.target.closest('a[href]');
    if(!a||a.closest('#guestGate')||B.AuthStore.get()||a.origin!==location.origin)return;
    const path=a.pathname.split('/').pop();
    if(!['account.html','orders.html','tickets.html','my-books.html','pages.html','login.html'].includes(path))return;
    if(path==='my-books.html'&&B.Api.orders.guestAccess())return;
    e.preventDefault();e.stopImmediatePropagation();
    B.requireLogin(false,path==='login.html'?location.pathname:a.pathname+a.search);
  },true);
})(window.Bookivo);
