(()=>{
const stage=document.querySelector('.spotlight'),v=stage.querySelector("video"),nav=stage.querySelector("nav"),link=nav.querySelector("a"),btn=nav.querySelector("button");
stage.style.cssText="position:relative;container-type:inline-size;min-width:0";
const series=link.href;
const slides=[v,...['portraits','bundle'].map((n,i)=>{
 const a=document.createElement('a'),img=new Image();
 a.href=i?series:'250-cinematic-portrait-prompts/';
 img.alt=i?'Explore Master Series for ₹699':'Explore 250 Cinematic Portrait Prompts for ₹99';
 img.src='images/showcase/Explore-'+n+'.webp';a.className='offer';a.append(img);stage.insertBefore(a,nav);return a
})];
const frame=document.createElement("div");stage.prepend(frame);frame.style.position="relative";frame.append(...slides,link);link.className='end';link.textContent='Explore Now →';link.ariaLabel='Explore Master Series';

let index=0,playing=false,timer,remaining=3500,start;
function icon(b,label,path){b.title=label;b.ariaLabel=label;b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'}
function add(fn){let b=document.createElement('button');b.onclick=fn;nav.append(b);return b}
icon(add(()=>show(index+2)),'Previous slide','M15 5l-7 7 7 7');
const dots=slides.map((s,i)=>{let b=add(()=>show(i));b.className='dot';b.ariaLabel=['Commercial','Portrait prompts','Master Series'][i];return b});
icon(add(()=>show(index+1)),'Next slide','M9 5l7 7-7 7');
const sound=add(()=>{v.muted=!v.muted;volume()});
function volume(){icon(sound,v.muted?'Unmute':'Mute','M3 9h4l6-5v16l-6-5H3z '+(v.muted?'M17 10l5 5m0-5-5 5':'M16 8q4 4 0 8m3-11q7 7 0 14'))}
volume();
function end(){link.hidden=index!==0||v.currentTime<13.25}
v.ontimeupdate=end;
function tick(){end();if(!v.paused)requestAnimationFrame(tick)}v.onplay=tick;
function play(on){
 clearTimeout(timer);if(index&&playing)remaining-=performance.now()-start;
 playing=on;icon(btn,on?'Pause':'Play',on?'M8 5v14M16 5v14':'M6 4l14 8-14 8z');
 if(!index){if(on)v.play().catch(()=>{if(!index&&v.paused)play(false)});else v.pause()}
 else if(on){start=performance.now();timer=setTimeout(()=>show(index+1),remaining)}
}
function show(n){
 const resume=playing;play(false);index=n%3;remaining=3500;
 slides.forEach((s,i)=>{s.style.display=i===index?'block':'none';dots[i].ariaCurrent=String(i===index)});
 if(!index)v.currentTime=0;sound.style.visibility=index?'hidden':'visible';end();play(resume)
}
btn.onclick=()=>play(!playing);v.onended=()=>show(1);show(0);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play(true);
})();
