'use strict';
(function(B){
  B.PageHandlers.read=async function(){
    const root=document.querySelector('#pageMain');
    const guest=!B.AuthStore.get();
    if(guest&&!B.Api.orders.guestAccess()){B.Api.orders.signIn();return;}
    const id=new URLSearchParams(location.search).get('book');
    const local=await B.Api.books.get(id);
    if(!local){root.innerHTML='<p>Book unavailable. <a href="my-books.html">My Shelf</a></p>';return;}
    let entry;
    try{[entry]=await B.Api.orders.library(local.id);}catch{
      root.innerHTML='<p role="alert">Your library could not be reached. <button onclick="location.reload()">Retry</button></p>';return;
    }
    if(!entry){
      root.innerHTML='<section class="empty-state"><h1>This book is not on your shelf</h1><a class="btn btn-primary">Explore book</a></section>';
      root.querySelector('a').href=local.url || 'books.html';return;
    }
    const book=entry.book, bucket=B.supabase.storage.from('bookivo-private-books');
    if(local.audio){
      const esc=B.Dom.escapeHTML;
      root.innerHTML=`<section style="margin:4vh auto;max-width:560px;padding:22px;text-align:center;background:white;color:#102445;border-radius:22px">
        <a href="my-books.html">← My Shelf</a>
        <img style="display:block;width:155px;margin:20px auto;border-radius:9px" src="${esc(local.cover)}" alt="">
        <h1 style="font-size:28px;line-height:1.2">${esc(local.title)}</h1>
        <p>Hindi · 30 min · MP3</p><audio controls preload="metadata" style="width:100%;margin:16px 0"></audio>
        <p role="status">Loading your audio…</p><a class="btn btn-primary" hidden>Download MP3</a></section>`;
      const player=root.querySelector('audio'),status=root.querySelector('[role=status]'),link=root.querySelector('[download],a.btn');
      const key='bv_position_'+(guest?B.Api.orders.guestAccess().id:B.AuthStore.get().id)+'_'+id;
      const fail=()=>{status.textContent='Unable to load this recording. ';const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>location.reload();status.append(retry);};
      try{
        let blob;
        if(guest){
          const signed=await B.Api.orders.action('guest-library',B.Api.orders.guestAccess(id));
          const response=await fetch(signed.url);
          if(!response.ok)throw new Error('Audio unavailable');
          blob=await response.blob();
        }else blob=await B.Api.orders.result(bucket.download(book.storage_prefix+'/summary.mp3'));
        const url=URL.createObjectURL(blob);
        player.onloadedmetadata=()=>{status.textContent='';const pos=Number(localStorage.getItem(key));if(pos>0&&pos<player.duration)player.currentTime=pos;};
        player.ontimeupdate=()=>{if(player.currentTime>0)localStorage.setItem(key,String(Math.floor(player.currentTime)));};
        player.onended=()=>localStorage.removeItem(key);
        player.onerror=fail;player.src=url;
        link.href=url;link.download=local.slug+'.mp3';link.hidden=false;
        window.addEventListener('pagehide',e=>{player.pause();if(!e.persisted)URL.revokeObjectURL(url);});
      }catch{fail();}
      return;
    }
    root.innerHTML=`<section class="library-reader"><header><a href="my-books.html">← My Shelf</a><strong>${B.Dom.escapeHTML(book.title)}</strong><button data-unread>Mark unread</button><button data-finish hidden>Mark finished</button></header><p role="status" data-save></p><div data-stage></div></section>`;
    const note=root.querySelector('[data-save]'), finish=root.querySelector('[data-finish]');
    if(guest){
      root.querySelector('[data-unread]').hidden=true;
      note.textContent='Guest access · Sign in with your checkout email to save progress.';
    }
    let revision=entry.revision, pending,writing=false,locked=false,timer,lastKey='',exiting=false;
    async function drain(){
      if(writing||locked)return;
      writing=true;
      try{
        while(pending&&!locked){
          const write=pending;pending=null;
          try{
            const saved=await B.Api.orders.action('progress',{book:book.id,revision,...write});revision=saved.revision;
            if(write.state==='next_up'||write.state==='finished'){location.assign('my-books.html');return;}
            note.textContent='';
          }catch(error){locked=true;pending=null;note.textContent=error.message+' Reload the reader to continue saving.';}
        }
      }finally{writing=false;}
    }
    function save(page,state='currently_reading'){
      if(locked || exiting || lastKey===page+state)return;
      lastKey=page+state;pending={page,state};clearTimeout(timer);
      if(state!=='currently_reading'){exiting=true;void drain();}else timer=setTimeout(drain,420);
    }
    if(B.Download.serverOnly(local)){
      const download=document.createElement('button');
      download.textContent='Download';
      download.onclick=()=>B.Download.warning();
      root.querySelector('header').append(download);
    }
    let last=entry.last_page, prompts;
    window.BookivoReader={start:last,total:book.pages,bookId:book.id,
      pdf:()=>book.id==='book-7' ? B.Api.orders.result(bucket.download(book.storage_prefix+'/book.pdf')) : B.Download.pdf(local),
      download:(button,blob)=>B.Download.start(local,button,blob),filename:local.slug+'.pdf',
      setExpanded(expanded){
        root.querySelector('[data-stage]').classList.toggle('page-expanded',expanded);
        root.querySelector('header').inert=expanded;
      },
      async image(page){
        if(!Number.isInteger(page)||page<1||page>book.pages)throw Error('Invalid page');
        return B.Api.orders.result(bucket.download(book.storage_prefix+'/images/page'+page+'.png'));
      },
      async prompt(page){
        if(book.id==='book-7' ? page<23||page>272 : book.id!=='book-2'||page<5||page>29)return null;
        if(!prompts)prompts=await (await B.Api.orders.result(bucket.download(book.storage_prefix+'/prompts.json'))).text().then(JSON.parse);
        return prompts[page];
      },
      progress(page){if(guest)return;last=page;finish.hidden=page!==book.pages;save(page);}
    };
    finish.onclick=()=>{if(last===book.pages)save(last,'finished');};
    root.querySelector('[data-unread]').onclick=()=>save(1,'next_up');
    const frame=document.createElement('iframe');
    frame.title=book.title;frame.src=local.pdf?'pdf-reader/index.html':'reader/index.html';frame.allow='clipboard-write; fullscreen';
    root.querySelector('[data-stage]').append(frame);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)void drain();});
    window.addEventListener('pagehide',()=>{void drain();});
    B.AuthStore.subscribe(()=>{if(B.AuthStore.get()?.id!==entry.user_id){frame.remove();location.replace('my-books.html');}});
  };
})(window.Bookivo);

