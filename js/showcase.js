(()=>{
const stage=document.querySelector('.spotlight'),v=stage.querySelector("video"),nav=stage.querySelector("nav"),link=nav.querySelector("a"),btn=nav.querySelector("button");
stage.style.cssText="position:relative;container-type:inline-size;min-width:0";
const series=link.href;
const slides=['A-Bookivo','B-Portraits-Motion','C-Series'];
const frame=document.createElement('div'),progress=document.createElement('div');
progress.className='film-progress';
stage.prepend(frame);frame.style.position='relative';frame.append(v,link,nav,progress);
link.textContent='';link.className='film-link';
let index=0,playing=false,inView=true;
function icon(b,label,path){b.title=label;b.ariaLabel=label;b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'}
function add(fn){let b=document.createElement('button');b.onclick=fn;nav.append(b);return b}
icon(add(()=>show(index+2)),'Previous slide','M15 5l-7 7 7 7');
const dots=slides.map((s,i)=>{let b=add(()=>show(i));b.className='dot';b.ariaLabel=['Commercial','Portrait prompts','Master Series'][i];return b});
icon(add(()=>show(index+1)),'Next slide','M9 5l7 7-7 7');
const sound=add(()=>{v.muted=!v.muted;volume()});
function volume(){icon(sound,v.muted?'Unmute':'Mute','M3 9h4l6-5v16l-6-5H3z '+(v.muted?'M17 10l5 5m0-5-5 5':'M16 8q4 4 0 8m3-11q7 7 0 14'))}
volume();
function end(){
 link.hidden=v.currentTime<[15.28,0,2.03][index];
 progress.style.transform='scaleX('+(v.currentTime/v.duration||0)+')';
}
v.ontimeupdate=end;
let raf;
function tick(){end();if(!v.paused)raf=requestAnimationFrame(tick)}
v.onplay=()=>{cancelAnimationFrame(raf);tick()};
function play(on){
 playing=on;
 icon(btn,on?'Pause':'Play',on?'M6 5h4v14H6zM14 5h4v14h-4z':'M6 4l14 8-14 8z');
 if(on&&inView&&!document.hidden)v.play().catch(()=>{if(v.paused&&inView&&!document.hidden)play(false)});else v.pause();
}
function show(n){
 index=n%3;
 const src='images/showcase/'+slides[index]+'.mp4';
 if(v.getAttribute('src')!==src){v.removeAttribute('poster');v.src=src}
 frame.dataset.slide=index;
 link.href=index===1?'250-cinematic-portrait-prompts/':series;
 link.ariaLabel=index===1?'Explore cinematic portraits':'Explore Master Series';
 v.ariaLabel=['Bookivo commercial','250 cinematic portrait prompts for ₹99','Master Series for ₹777'][index];
 dots.forEach((b,i)=>b.ariaCurrent=String(i===index));
 sound.style.visibility=index===2?'hidden':'visible';end();play(playing)
}
let touch;
frame.addEventListener('touchstart',event=>{
 touch=event.touches.length===1?event.touches[0]:null;
},{passive:true});
frame.addEventListener('touchend',event=>{
 if(!touch)return;
 const dx=event.changedTouches[0].clientX-touch.clientX;
 const dy=event.changedTouches[0].clientY-touch.clientY;
 touch=null;
 if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.4){
  if(event.cancelable)event.preventDefault();
  show(index+(dx<0?1:2));
 }
});
new IntersectionObserver(([entry])=>{
 inView=entry.intersectionRatio>=.25;
 play(playing);
},{threshold:[0,.25]}).observe(frame);
document.addEventListener('visibilitychange',()=>play(playing));
btn.onclick=()=>play(!playing);v.onended=()=>show(index+1);show(0);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play(true);
})();
