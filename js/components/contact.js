'use strict';
(function (w) {
  function init() {
    document.addEventListener('click', event => {
      if (event.target.closest('[data-contact-open]')) w.Bookivo.Modal.open('contactModal');
    });
    const form=document.querySelector('#contactModal form');
    if(!form)return;
    const out=form.querySelector('[data-contact-message]');
    let timer;
    function error(msg){
      clearTimeout(timer);out.classList.add('issue-error');out.textContent=msg;
      out.scrollIntoView({block:'nearest'});
      timer=setTimeout(()=>{out.textContent='';out.classList.remove('issue-error')},2000);
    }
    form.querySelector('.issue-replies').onclick=async()=>{
      if(w.Bookivo.AuthStore.get()){location.href='tickets.html';return}
      const ids=JSON.parse(localStorage.getItem('bvGuestReceipts')||'[]');
      if(!ids.length){out.textContent='No guest messages on this device. Sign in for account replies.';return}
      try{
        const replies=await w.Bookivo.Api.orders.action('guest-replies',{ids});
        out.style.whiteSpace='pre-wrap';
        out.textContent=replies.map(r=>r.topic+' — '+(r.bv_admin_replies.map(m=>m.body).join(' / ')||'Awaiting a reply')).join('\n');
      }catch(e){error(e.message)}
    };
    document.addEventListener('submit', async event => {
      const form = event.target.closest('[data-contact-form]');
      if (!form) return;
      event.preventDefault();
      if(!form.elements.name.value.trim())return error('Enter your full name.');
      if(!form.elements.email.validity.valid)return error('Enter a valid email address.');
      if(!form.elements.topic.value)return error('Select an issue category.');
      if(!form.elements.message.value.trim())return error('Enter a message.');
      clearTimeout(timer);out.classList.remove('issue-error');
      const message = form.elements.message.value.trim();
      const button = form.querySelector('[type="submit"]');
      if (!message) { form.elements.message.focus(); return; }
      button.disabled = true;
      if (out) out.textContent = 'Sendingâ€¦';
      try {
        const ticket = await w.Bookivo.Api.support.createTicket({
          name: form.elements.name.value.trim(),
          email: form.elements.email.value.trim(),
          subject: 'Contact Us message',
          topic: form.elements.topic.value,
          message
        });
        if(!w.Bookivo.AuthStore.get())try{localStorage.setItem('bvGuestReceipts',JSON.stringify([ticket.id,...JSON.parse(localStorage.getItem('bvGuestReceipts')||'[]')].slice(0,15)))}catch{}
        form.reset();
        if (out) out.textContent = `Message sent. Reference ${ticket.id}.`;
        w.Bookivo.Toast.show('Your message has been sent.', 'success');
        setTimeout(() => w.Bookivo.Modal.close('contactModal'), 650);
      } catch (error) {
        if (out) out.textContent = error.message;
        w.Bookivo.Toast.show(error.message || 'Message could not be sent. Please try again.', 'error');
      } finally {
        button.disabled = false;
      }
    });
  }
  w.Bookivo.Contact = { init, open: () => w.Bookivo.Modal.open('contactModal') };
})(window);
