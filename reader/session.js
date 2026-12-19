'use strict';
(async function(){
  const status=document.getElementById('readerStatus');
  const context=window.parent!==window && window.parent.BookivoReader;
  if(!context){status.textContent='Open this reader from My Shelf.';return;}
  const cache=new Map(),pending=new Set(),failed=new Set();
  let center=context.start,closed=false;
  const reader={start:center,total:context.total,firstPrompt:context.bookId==='book-7'?23:5,lastPrompt:context.bookId==='book-7'?272:29,promptsEnabled:['book-2','book-7'].includes(context.bookId),prompt:context.prompt,setExpanded:context.setExpanded,visit};
  const wanted=()=>[center,center+1,center-1,center+2,center-2].filter(p=>p>0&&p<=reader.total);
  function notice(){
    const missing=wanted().filter(p=>failed.has(p) && (p===center || p===center+1));
    status.replaceChildren();
    if(missing.length){
      status.append('Page '+missing.join(', ')+' unavailable. ');
      const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>{failed.clear();pump();};status.append(retry);
    } else if(!cache.has(center))status.textContent='Loading page '+center+'…';
  }
  let documentTask;
  async function openEdition(){
    if(!window.pdfjsLib)await new Promise((ok,fail)=>{
      const script=document.createElement('script');
      script.src='../pdf-reader/pdf.min.js';script.onload=ok;script.onerror=fail;
      document.head.appendChild(script);
    });
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='../pdf-reader/pdf.worker.min.js';
    const data=await (await context.pdf()).arrayBuffer();
    const doc=await window.pdfjsLib.getDocument({data,isEvalSupported:false}).promise;
    if(doc.numPages!==reader.total)throw Error('Edition mismatch');
    return doc;
  }
  async function renderPDF(n){
    documentTask ||= openEdition().catch(error=>{documentTask=null;throw error});
    const doc=await documentTask;
    const page=await doc.getPage(n);
    const viewport=page.getViewport({scale:1});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    try{
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
      return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Render failed')),'image/jpeg',.95));
    }finally{canvas.width=0;page.cleanup()}
  }
  async function load(page){
    pending.add(page);
    try {
      const blob=await (context.bookId==="book-7"?renderPDF(page):context.image(page));
      if(!closed && wanted().includes(page)){
        const url=URL.createObjectURL(blob);cache.set(page,url);reader.onImage(page,url);
        if(page===center)context.progress(page);
      }
    } catch {if(!closed && wanted().includes(page))failed.add(page);}
    finally {pending.delete(page);if(!closed)pump();}
  }
  function pump(){
    notice();
    for(const p of wanted()){
      if(pending.size>=3)break;
      if(!pending.has(p)&&!cache.has(p)&&!failed.has(p))void load(p);
    }
  }
  function visit(page){
    if(closed)return;
    center=page;
    const active=new Set(wanted());
    for(const [p,url] of cache){
      if(!active.has(p)){reader.onImage(p,null);URL.revokeObjectURL(url);cache.delete(p);}
      else reader.onImage(p,url);
    }
    for(const p of failed)if(!active.has(p))failed.delete(p);
    if(cache.has(page))context.progress(page);
    pump();
  }
  window.addEventListener('pagehide',event=>{if(!event.persisted){closed=true;documentTask?.then(doc=>doc.destroy()).catch(()=>{});for(const url of cache.values())URL.revokeObjectURL(url);}});
  window.startBookivoReader(reader);
})();

