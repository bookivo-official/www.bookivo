'use strict';
(function (w) {
  function bucketKey(user) { return 'chat_usage_'+(user ? user.id : 'guest'); }
  function usage(user) { const now=Date.now(); const current=w.Bookivo.Storage.read(bucketKey(user), {start:now,count:0}); if(now-current.start>=3600000) return {start:now,count:0}; return current; }
  const B = w.Bookivo;
  B.Api = B.Api || {};
  function chatUser() {
    if (B.AuthStore) return B.AuthStore.get();
    const id = B.Storage.sessionRead('prime_account', null);
    return id ? {id} : null;
  }
  B.Api.chat = {
    async send(text, history=[], auth=B.supabase?.auth) {
      const user=chatUser();
      const state=usage(user);
      if(state.count>=20) throw new Error('You have reached the hourly limit. Please try again later or contact support.');
      const config=w.BOOKIVO_SUPABASE_CONFIG;
      const headers={apikey:config.publishableKey,'Content-Type':'application/json'};
      if(auth){
        const {data,error}=await auth.getSession();
        if(error) throw new Error('Please sign in again to continue.');
        if(data.session) headers.Authorization='Bearer '+data.session.access_token;
      }
      const messages=history.slice(-6).map(m=>({role:m.role==='bot'?'assistant':'user',content:m.text.slice(0,800)}));
      const response=await fetch(config.url+'/functions/v1/bookivo-prime',{
        method:'POST',headers,body:JSON.stringify({text,history:messages})
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok || typeof data.reply!=='string') throw new Error(data.error||'PRIME could not respond. Please use Contact Us.');
      state.count++;
      B.Storage.write(bucketKey(user),state);
      const bundle=/master series|bundle|all (?:7|seven)|7 (?:ebooks|books)|सात किताब/i.test(text+' '+data.reply);
      const reply=bundle?data.reply.replace(/\b699\b/g,'777'):data.reply;
      return {reply,left:20-state.count};
    },
    async remaining(){return 20-usage(chatUser()).count;}
  };
})(window);
