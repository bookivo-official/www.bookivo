'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.Bookivo = root.Bookivo || {}; root.Bookivo.Pricing = api; }
})(typeof window !== 'undefined' ? window : null, function () {
  const COUPONS = Object.freeze({ BOOKIVO: 2, WELCOME10: 10, NEWYEAR15: 15, FESTIVE20: 20 });
  const SCRATCH_ODDS = Object.freeze([{ pages: 8, weight: 10 }, { pages: 10, weight: 50 }, { pages: 12, weight: 25 }, { pages: 16, weight: 15 }]);
  function clampPercent(value) { return Math.max(0, Math.min(100, Number(value) || 0)); }
  function getISTDate(date) {
    const d = new Date(date);
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
    const part = type => Number(parts.find(p => p.type === type).value);
    return { year: part('year'), month: part('month'), day: part('day') };
  }
  function is19thIST(date) { return getISTDate(date).day === 19; }
  const seriesIds=['book-5','book-6','book-8','book-9','book-10','book-11','book-12'];
  function fullSeries(items){
    return [3,7].includes(items.length) && new Set(items.map(b=>b.id)).size===items.length && items.every(b=>seriesIds.includes(b.id));
  }
  function calculateOrder(input) {
    const items = Array.isArray(input.items) ? input.items : [];
    const mode = input.mode || 'none';
    const now = input.nowIST == null ? new Date(0) : input.nowIST;
    const subtotal = items.reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.price) || 0)), 0);
    const warnings = [];
    let couponRate = 0;
    let label = '';
    let requestedPages = 0;
    const code = String(input.couponCode || '').trim().toUpperCase();
    if(fullSeries(items)){
      const total=Math.min(subtotal,items.length===7?777:499);
      let sum=0,allocated=0;
      const lines=[...items].sort((a,b)=>a.id<b.id?-1:1).map(item=>{
        sum+=item.price;
        const next=Math.round(sum*total/subtotal),due=next-allocated;
        allocated=next;
        return {...item,discount:item.price-due,total:due};
      });
      if(items.length===7 && mode==='coupon' && code && code!=='MASTER_SERIES'){
        const offers=typeof window!=='undefined'?window.bookivoSettings?.offers:input.offers;
        const offer=offers?.find(o=>o.code===code && code!=='PARTNER_PATTERN') || (/^BOOKIVO[0-9]{3,}$/.test(code)&&offers?.find(o=>o.code==='PARTNER_PATTERN'));
        if(offer){
          let left=Math.min(offer.cap??Infinity,total*100-(offer.percent===100?0:100)),saved=0;
          for(const line of lines){
            if(line.price*100<=offer.minimum || (offer.book_ids&&!offer.book_ids.includes(line.id)))continue;
            const extra=Math.min(left,Math.round(line.total*offer.percent));
            left-=extra;saved+=extra;line.total-=extra/100;line.discount+=extra/100;
          }
          if(saved)return whole({lines,subtotal,total:total-saved/100,appliedLabel:'MASTER_SERIES + '+code,pagesUsed:0,warnings});
        }
        warnings.push('This coupon cannot be applied to this bundle.');
      }
      return {lines,subtotal,total,discountTotal:subtotal-total,appliedLabel:'MASTER_SERIES',pagesUsed:0,warnings,rounding:0};
    }
    if(code==='MASTER_SERIES')warnings.push('Choose three or seven Master ebooks.');
    const offers=typeof window!=='undefined' ? window.bookivoSettings?.offers : input.offers;
    if(mode==='coupon' && offers && code){
      const offer=offers.find(o=>o.code===code && code!=='PARTNER_PATTERN') || (/^BOOKIVO\d{3,}$/.test(code) && offers.find(o=>o.code==='PARTNER_PATTERN'));
      let remaining=Math.min(offer?.cap??Infinity,Math.max(0,subtotal*100-(offer?.percent===100 ? 0 : 100)));
      const byId=new Map();
      for(const item of [...items].sort((a,b)=>String(a.id).localeCompare(String(b.id)))){
        const price=Math.round(item.price*100);
        const cents=item.id!=='book-4' && offer && (!offer.book_ids || offer.book_ids.includes(item.id)) && price>offer.minimum ? Math.min(remaining,Math.round(price*offer.percent/100)):0;
        remaining-=cents;byId.set(item.id,cents/100);
      }
      const lines=items.map(item=>({...item,discount:byId.get(item.id),total:item.price-byId.get(item.id)}));
      const discountTotal=lines.reduce((n,i)=>n+i.discount,0);
      if(!discountTotal)warnings.push('This offer is unavailable for these ebooks.');
      return whole({lines,subtotal,total:subtotal-discountTotal,discountTotal,appliedLabel:discountTotal?code:'',pagesUsed:0,warnings});
    }
    if (mode === 'coupon') {
      if (code === 'TODAY_IS_19') {
        if (is19thIST(now)) { couponRate = 19; label = '19th-day code, 19%'; }
        else warnings.push('This code works only on the 19th of every month');
      } else if (Object.prototype.hasOwnProperty.call(COUPONS, code)) {
        if(code==='BOOKIVO' && !items.some(book=>book.price>100)) warnings.push('BOOKIVO applies to ebooks priced above ₹100.');
        couponRate = clampPercent(COUPONS[code]); label = `Coupon ${code}, ${couponRate}%`;
      } else if (/^BOOKIVO\d{3,}$/.test(code)) {
        couponRate = 5; label = 'Partner code, 5%';
      } else if (code) warnings.push('We could not find that coupon code');
    } else if (mode === 'pages') {
      requestedPages = Math.max(0, Math.floor(Number(input.pagesToUse) || 0));
      const balance = Math.max(0, Math.floor(Number(input.pagesBalance) || 0));
      const maxAllowed = items.reduce((sum, item) => {
        const price = Math.max(0, Math.floor(Number(item.price) || 0));
        return sum + (price > 99 ? Math.floor(price * 0.20) : 0);
      }, 0);
      requestedPages = Math.min(requestedPages, balance, maxAllowed);
      label = requestedPages ? 'Bookivo Pages' : '';
    }
    let pagesLeft = requestedPages;
    let pagesUsed = 0;
    const lines = items.map(item => {
      const price = Math.max(0, Math.floor(Number(item.price) || 0));
      let discount = 0;
      if (item.id === 'book-4') discount = 0;
      else if (couponRate && String(input.couponCode).trim().toUpperCase()==='BOOKIVO') discount = price > 100 ? Math.round(price * 2) / 100 : 0;
      else if (mode === 'coupon' && couponRate) discount = Math.floor(price * clampPercent(couponRate) / 100);
      if (mode === 'pages' && price > 99) {
        discount = Math.min(pagesLeft, Math.floor(price * 0.20));
        pagesLeft -= discount; pagesUsed += discount;
      }
      return { id: item.id, title: item.title, price, discount, total: price - discount };
    });
    const discountTotal = lines.reduce((sum, line) => sum + line.discount, 0);
    return whole({ lines, subtotal, discountTotal, total: subtotal - discountTotal, appliedLabel: discountTotal ? label : '', pagesUsed, warnings });
  }
  function whole(result){let cents=Math.round(result.total*100)%100;result.rounding=cents/100;for(const line of result.lines.filter(line=>line.id!=='book-4').sort((a,b)=>b.discount-a.discount || String(b.id).localeCompare(String(a.id)))){const take=Math.min(cents,Math.round(line.total*100));line.discount+=take/100;line.total-=take/100;cents-=take;}result.total=Math.floor(Math.round(result.total*100)/100);result.discountTotal=result.subtotal-result.total;return result;}
  function pagesEarned(items) { return (items || []).reduce((sum, item) => sum + (Number(item.price) > 249 ? 50 : 0), 0); }
  return { seriesIds, fullSeries, COUPONS, SCRATCH_ODDS, getISTDate, is19thIST, clampPercent, calculateOrder, pagesEarned };
});

