const assert=require('node:assert/strict');
const pricing=require('../js/lib/pricing.js');
global.window={Bookivo:{Data:{}}};
require('../js/data/books.js');
const catalog=window.Bookivo.Data.books;
const series=pricing.seriesIds.map(id=>catalog.find(b=>b.id===id));
assert.deepEqual(series.map(b=>b.price),[149,149,199,249,199,299,249]);
assert.equal(catalog.find(b=>b.id==='book-4').price,0);
for(let mask=1;mask<128;mask++){
  const items=series.filter((_,i)=>mask&(1<<i));
  const result=pricing.calculateOrder({items});
  const sum=items.reduce((s,b)=>s+b.price,0);
  const expected=items.length===7?777:items.length===3?Math.min(499,sum):sum;
  assert.equal(result.total,expected);
  assert.equal(result.lines.reduce((s,b)=>s+b.total,0),expected);
}
console.log('127 Master Series selections passed');

window.bookivoSettings={offers:[{code:'TEN',percent:10,minimum:0}]};
assert.equal(pricing.calculateOrder({items:series,mode:'coupon',couponCode:'TEN'}).total,699);
assert.equal(pricing.calculateOrder({items:series,mode:'coupon',couponCode:'INVALID'}).total,777);
