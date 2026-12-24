'use strict';
(function (w) {
  w.Bookivo.Api.coupons = {
    async validate(code, items, now) {
      if(/^BOOKIVO[0-9]{3,}$/.test(code)){const {data,error}=await w.Bookivo.supabase.rpc('bp_v2_offer',{code});if(error)throw new Error('Could not verify the partner code. Retry.');if(!data)return {valid:false,message:'Invalid or inactive Bookivo partner code'};}
      const result=await w.Bookivo.Api.orders.action('coupon',{code,books:items.map(b=>b.id)});
      if(result.valid){const offers=w.bookivoSettings.offers||[];w.bookivoSettings.offers=[...offers.filter(o=>o.code!==result.offer.code),{...offers.find(o=>o.code===result.offer.code),...result.offer}];}
      return result;
    },
    async list() { return (w.bookivoSettings?.offers||[]).filter(o=>o.listed).map(o=>({...o,validity:o.expires?'Ends '+new Date(o.expires).toLocaleString():'No expiry'})); }
  };
})(window);

