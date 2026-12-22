'use strict';
(function (B) {
  async function result(query) {
    const {data,error}=await query;
    if(error) throw new Error(error.message);
    return data;
  }
  async function action(action, values={}) {
    const {data,error}=await B.supabase.functions.invoke(values.images?.length?'bookivo-store/attachments':'bookivo-store',{body:{action,...values}});
    if(error) {
      const detail=await error.context?.json?.().catch(()=>null);
      throw new Error(detail?.error || error.message || 'Please retry.');
    }
    return data;
  }
  function signIn() {
    const next=new URL(location.href);
    sessionStorage.setItem('bv_after_signin',next.pathname+next.search);
    B.requireLogin();
  }
  function guestAccess(book){
    const id=sessionStorage.getItem('bv_pdf_order');
    const guestToken=id && sessionStorage.getItem('bv_guest_token_'+id);
    return guestToken ? {id,guestToken,book} : null;
  }
  async function library(id) {
    if(!B.AuthStore.get() && guestAccess()){
      const {rows}=await action('guest-library',guestAccess());
      return Promise.all(rows.filter(r=>!id||r.book_id===id).map(async r=>({...r,book:await B.Api.books.get(r.book_id)})));
    }
    let query=B.supabase.from('bv_library').select('*,book:bv_books(*)').is('revoked_at',null);
    if(id) query=query.eq('book_id',id);
    return result(query.order('purchased_at',{ascending:false}));
  }
  function present(row) {
    return {orderId:row.id,createdAt:row.created_at,status:row.status,ownerId:row.user_id,
      items:row.bv_order_items.map(i=>({id:i.book_id,title:i.bv_books.title})),pricing:{total:row.amount/100}};
  }
  const selection='*,bv_order_items(book_id,bv_books(title))';
  B.Api.orders={guestAccess,result,action,signIn,library,
    async owns(id){return B.AuthStore.get() ? (await library(id)).length>0 : false;},
    async ownedBooks(){return (await library()).map(row=>row.book);},
    async list(){
      const rows=await result(B.supabase.from('bv_orders').select(selection).neq('status','expired').order('created_at',{ascending:false}));
      return rows.filter(row=>!['pending','failed'].includes(row.status)||Date.parse(row.created_at)+900000>Date.now()).map(present);
    },
    async createOrder(details){
      const user=B.AuthStore.get();
      const owner=user?.id || details.email.trim().toLowerCase();
      const fingerprint=JSON.stringify([owner,details.books,details.bits,details.coupon,details.expectedAmount]);
      const slots=JSON.parse(sessionStorage.getItem('bv_open_checkouts')||'[]').filter(slot=>slot.expiresAt>Date.now());
      const saved=slots.find(slot=>slot.fingerprint===fingerprint);
      const id=saved?.id || crypto.randomUUID();
      const remember=slot=>{
        const rest=slots.filter(item=>item.fingerprint!==fingerprint);
        if(slot)rest.push(slot);
        sessionStorage.setItem('bv_open_checkouts',JSON.stringify(rest));
      };
      remember(saved || {id,fingerprint,expiresAt:Date.now()+900000});
      try {
        let guestToken;
        if(!user){
          guestToken=sessionStorage.getItem('bv_guest_token_'+id)||crypto.randomUUID();
          sessionStorage.setItem('bv_guest_token_'+id,guestToken);
          await action('guest-start',{id,email:details.email,token:guestToken});
        }
        const order=await action('checkout',{...details,id,guestToken});
        remember(order.paid?null:{id:order.id,fingerprint,expiresAt:order.expiresAt||Date.now()+900000});
        return order;
      } catch(error){
        if(['This payment session has ended.','Start a new checkout.'].includes(error.message)){
          remember(null);
          if(saved)return this.createOrder(details);
        }
        throw error;
      }
    },
    async getStatus(id){
      if(!B.AuthStore.get()){
        const guestToken=sessionStorage.getItem('bv_guest_token_'+id)||sessionStorage.getItem('bv_guest_token');
        if(!guestToken){signIn();return null;}
        const order=await action('status',{id,guestToken});
        return {orderId:id,status:order.status,guest:true,items:order.items||[],pricing:{total:(order.amount||0)/100}};
      }
      let row=await result(B.supabase.from('bv_orders').select(selection).eq('id',id).maybeSingle());
      if(!row)return null;
      if(['pending','failed'].includes(row.status)) row.status=(await action('status',{id})).status;
      return present(row);
    }
  };
})(window.Bookivo);

