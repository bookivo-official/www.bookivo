'use strict';
(function (w) {
  const B = w.Bookivo;
  B.PageHandlers = B.PageHandlers || {};
  B.Runtime = {
    async start() {
      const page = document.body.dataset.page;
      B.Storage.removeLegacy();
      if (B.AuthStore.get()) sessionStorage.removeItem('bv_after_signin');
      if (page !== 'read') {
        await B.Shell.init();
        if (B.AuthStore.get()) B.Api.pages.getBalance().catch(() => {});
        if (page !== 'lp') B.Contact.init();
        let chatLoading;
        function loadChat(){
          if (!chatLoading) {
            chatLoading=new Promise((resolve,reject)=>{
              const script=document.createElement('script');
              script.src=new URL('js/components/chat.js',document.baseURI);
              script.onload=()=>{B.Chat.init();resolve();};
              script.onerror=()=>{chatLoading=null;reject(new Error('Chat could not load.'));};
              document.head.append(script);
            });
          }
          return chatLoading;
        }
        document.addEventListener('click',event=>{
          if (!B.Chat && event.target.closest('[data-chat-open]')) {
            B.Storage.sessionWrite('prime_open',true);
            loadChat().catch(()=>B.Toast.show('Chat could not load. Please try again.','error'));
          }
        },true);
        const idleChat=()=>loadChat().catch(()=>{});
        if (window.requestIdleCallback) window.requestIdleCallback(idleChat,{timeout:500});
        else setTimeout(idleChat,0);
        B.Checkout.init();
        B.Accordion?.init();
      }
      B.Track.event('PageView');
      if (B.PageHandlers[page]) await B.PageHandlers[page]();
      B.ensureProfileName?.().catch(()=>{});
    }
  };
})(window);
