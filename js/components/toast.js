'use strict';
(function (w) {
  let timer;
  function show(message, type, duration=3000, action) {
    let node = document.getElementById('bookivo-toast');
    if (!node) { node=document.createElement('div'); node.id='bookivo-toast'; node.className='toast'; node.setAttribute('role','status'); node.setAttribute('aria-live','polite'); document.body.appendChild(node); }
    node.textContent=message;
    if(action){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=action.label;
      button.onclick=()=>{ hide(); action.run(); };
      node.append(' ',button);
    }
    function hide(){
      node.classList.remove('is-visible');
      node.querySelector('button')?.remove();
    }
    node.dataset.type=type||'info';
    node.classList.add('is-visible');
    clearTimeout(timer);
    timer=setTimeout(hide,duration);
  }
  w.Bookivo.Toast={show}; w.showToast=show;
})(window);

