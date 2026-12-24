'use strict';
(function () {
  const page=document.body.dataset.page||'not-found';
  // A verified Bookivo partner link keeps its referral for 30 days. Validation occurs at checkout.
  try {const code=String(new URLSearchParams(location.search).get('partner')||'').trim().toUpperCase();if(/^BOOKIVO[0-9]{3,}$/.test(code)){localStorage.setItem('bv_partner_referral',JSON.stringify({code,expires:Date.now()+30*86400000}));sessionStorage.setItem('bv_selected_coupon',code);}}catch{}
  // Render navigation before the session and store settings finish loading.
  if(page!=='read' && page!=='lp'){
    const early={header:"<header class=\"site-header\" id=\"siteHeader\"><div class=\"header-inner\"><button class=\"menu-button icon-button\" type=\"button\" data-menu-open aria-label=\"Open more options\" aria-controls=\"menuDrawer\" aria-expanded=\"false\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 6h16M4 12h16M4 18h16\"></path></svg></button><a class=\"brand\" href=\"index.html\" aria-label=\"Bookivo home\"><img src=\"images/brand-small.webp\" width=\"48\" height=\"48\" alt=\"\"><span>BOOKIVO</span></a><form action=\"books.html\" class=\"header-search\" data-header-search role=\"search\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><circle cx=\"11\" cy=\"11\" r=\"7.2\"></circle><path d=\"m16.2 16.2 4.3 4.3\"></path></svg><input name=\"q\" type=\"search\" placeholder=\"Search books...\" aria-label=\"Search books\"><button type=\"button\" data-header-search-clear aria-label=\"Clear search\">\u00d7</button></form><button class=\"mobile-search icon-button\" type=\"button\" data-search-open aria-label=\"Search\">\u2315</button><a class=\"pages-chip\" href=\"pages.html\"><img src=\"images/bookivo-bits.png\" alt=\"\" width=\"26\" height=\"26\"><span>Bookivo Bits <b data-pages-balance>0</b></span></a><a class=\"header-cart\" href=\"cart.html\" aria-label=\"Cart, 0 items\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z\"></path><path d=\"M3 6h18\"></path><path d=\"M16 10a4 4 0 0 1-8 0\"></path></svg><span class=\"cart-badge\" data-cart-badge hidden>0</span></a><a class=\"header-account icon-button\" href=\"account.html\" aria-label=\"My account\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4\"></circle><path d=\"M4.5 20a7.5 7.5 0 0 1 15 0\"></path></svg></a></div></header>",nav:"<nav class=\"secondary-nav\" aria-label=\"Main navigation\"><div class=\"secondary-nav__inner\"><a href=\"index.html\" data-nav-home>Home</a><button type=\"button\" data-category-open aria-controls=\"categoryDrawer\" aria-expanded=\"false\">All categories</button><a href=\"new-releases.html\">New Releases</a><a href=\"bestsellers.html\">Bestsellers</a><a href=\"category.html?slug=self-growth\">Self Growth</a><a href=\"category.html?slug=financials\">Financials</a><a href=\"category.html?slug=self-care\">Self Care</a><a href=\"books.html\">More</a></div></nav>",floating:"<div class=\"floating-actions\"><button class=\"contact-fab\" type=\"button\" data-contact-open><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 5.5h18v13H3z\"></path><path d=\"m3 6.5 9 6.2 9-6.2\"></path></svg><span>Contact Us</span></button><button class=\"chat-fab\" type=\"button\" aria-controls=\"chatModal\" aria-expanded=\"false\" data-chat-open><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 11.5a7.5 7.5 0 0 1-8 7.5 8 8 0 0 1-3.3-.7L4 20l1.3-3.6A7.3 7.3 0 0 1 4 12C4 7.8 7.6 4.5 12 4.5s8 3.1 8 7Z\"></path></svg><span>Chat PRIME</span></button></div>"};
    for(const [id,html] of Object.entries(early)){
      const slot=document.getElementById('shell-'+id);
      if(slot&&!slot.firstElementChild)slot.innerHTML=html;
    }
  }
  const pageScript={'master-series':'js/pages/master-series.js',home:'js/pages/home.js',book:'js/pages/book.js',book1:'js/pages/book1.js',catalogue:'js/pages/catalogue.js',category:'js/pages/catalogue.js','new-releases':'js/pages/catalogue.js',bestsellers:'js/pages/catalogue.js',cart:'js/pages/cart.js',thankyou:'js/pages/thankyou.js',account:'js/pages/account.js','my-books':'js/pages/shelf.js',orders:'js/pages/account.js',tickets:'js/pages/account.js',read:'js/pages/reader.js',pages:'js/pages/pages-balance.js',coupons:'js/pages/coupons.js',contact:'js/pages/contact-page.js',about:'js/pages/content.js',faq:'js/pages/content.js',terms:'js/pages/content.js',privacy:'js/pages/content.js','refund-policy':'js/pages/content.js','design-system':'js/pages/design-system.js','not-found':'js/pages/not-found.js'};
  const scripts=['js/components/storefront.generated.js',pageScript[page]||'js/pages/not-found.js'];
  const root=new URL('../',document.currentScript.src);
  // A product can be visible before the cart and checkout handlers are attached.
  let pendingButton;
  function queuePurchase(event){
    const button=event.target.closest('#buyNowBtn,#mpbBuyBtn,#addToCartBtn');
    if(!button)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(!pendingButton){
      pendingButton=button;
      button.setAttribute('aria-busy','true');
    }
  }
  if(page==='book1') document.addEventListener('click',queuePurchase,true);
  function load(path){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.async=false;s.src=new URL(path,root).href;s.onload=resolve;s.onerror=()=>reject(new Error('Could not load '+path));document.head.appendChild(s);});}
  (async()=>{
    try{
      await Promise.all(['js/vendor/supabase/supabase.js','supabase-config.js','js/store-status.js',...scripts].map(load));
      if(!await window.bookivoReady)return;
      await window.Bookivo.AuthStore.ready;
      // A direct partner URL is attributed once per visitor/code/day by the server.
      try{
        const code=String(new URLSearchParams(location.search).get('partner')||'').trim().toUpperCase();
        if(/^BOOKIVO[0-9]{3,}$/.test(code)&&window.Bookivo.supabase){
          let visitor=localStorage.getItem('bp_ref_visitor');if(!visitor){visitor=crypto.randomUUID();localStorage.setItem('bp_ref_visitor',visitor);}
          const {data,error}=await window.Bookivo.supabase.rpc('bp_v2_referral',{code,link:null,visitor});
          if(!error&&!data){
            const existing=JSON.parse(localStorage.getItem('bv_partner_referral')||'null');
            if(existing?.code===code)localStorage.removeItem('bv_partner_referral');
            if(sessionStorage.getItem('bv_selected_coupon')===code)sessionStorage.removeItem('bv_selected_coupon');
          }
        }
      }catch(e){console.warn('[Bookivo] referral visit unavailable',e);}

      await window.Bookivo.Runtime.start();
      if(page==='book1' && document.readyState==='loading'){
        await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
      }
    }catch(error){
      console.error('[Bookivo] startup failed',error);
      const main=document.getElementById('pageMain');
      if(main)main.innerHTML='<div class="empty-state"><h1>We could not load this page</h1><p>Please refresh and try again.</p></div>';
      return;
    }finally{
      document.removeEventListener('click',queuePurchase,true);
    }
    if(pendingButton?.isConnected){
      pendingButton.removeAttribute('aria-busy');
      pendingButton.click();
    }
  })();
})();

