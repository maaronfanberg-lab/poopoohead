/* Apsis • touch, camera, animation and print controls */
(() => {
'use strict';
const $=id=>document.getElementById(id), {scene,forms,track,rotation,Geometry,Light,Silver,clamp}=Apsis;
const {min,max,abs,sqrt,round,exp,hypot,cos,PI}=Math;
const room=$('room'),surface=$('surface'),nav=[...document.querySelectorAll('#gallery button')];
const about=$('about'), print=$('print'), header=document.querySelector('header'), footer=document.querySelector('footer');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
if(!touch){$('touch').textContent='Click to ripple';$('zoom').textContent='Scroll to zoom';}
const scenes=forms.map((f,id)=>scene(id)), G=new Geometry();
const brightness=[1.56,1.94,1.82,1.63,1.74];
let art=scenes[0],playing=!reduce,fullscreen=false,tuning=false,speed=1,animateValues=null;
let canvas=$('space'),gpu=null,ctx=null,soft=null,quality=1;
let cssW=0,cssH=0,ratio=1,view=null,lastView=null,currentView=null;
let frameID=0,lastTime=0,dirty=true,slow=0,frames=0,hold=false;
let noticeTimer,resizeID,stamp=0,assetURL,shotFile;
const hintOff=()=>room.classList.add('explored');
function tell(s,ms=1800){
  clearTimeout(noticeTimer);const el=$('notice');
  el.textContent=s;el.classList.add('active');
  noticeTimer=setTimeout(()=>el.classList.remove('active'),ms);
}
function request(){
  dirty=true;
  if(!frameID&&!document.hidden)frameID=requestAnimationFrame(draw);
}
function layout(now=false){
  const w=cssW,h=cssH,short=h<=540;
  let left=0,top=0,bottom=h,right=w;
  if(!fullscreen){
    top=header.getBoundingClientRect().bottom+(short?0:4);
    bottom=footer.getBoundingClientRect().top-(short?2:45);
    if(tuning){
      const panel=$('panel').getBoundingClientRect();
      if(w<=875&&(!short||w<=590)){
        if(h<710)top=3;
        bottom=panel.top-7;
      }else{
        right=panel.left-6;
        bottom=footer.getBoundingClientRect().top-9;
        if(h<520)top=0;
      }
    }
  }
  const wide=right-left,tall=max(80,bottom-top);
  const bx=wide*(fullscreen?.478:.464),by=tall*(fullscreen?.477:.474);
  const L=min(bx,by);
  view={x:(right+left)*.5,y:(top+bottom)*.5,L,bx:min(bx,L*1.22),by:min(by,L*1.32)};
  if(now||!currentView||reduce)currentView={...view};
  request();
}
function resize(){
  const w=room.clientWidth,h=room.clientHeight;
  if(w<=0||h<=0)return;
  cssW=w;cssH=h;
  const ceiling=gpu?2440000:750000;
  ratio=min(max(devicePixelRatio,1.45),2.65,sqrt(ceiling/(w*h)),3100/max(w,h));
  let W=round(w*ratio),H=round(h*ratio);
  if(canvas.width!==W||canvas.height!==H||(!soft&&!gpu)){
    canvas.width=W;canvas.height=H;
    if(gpu){
      try{gpu.resize(W,H)}catch(_){fallback();return}
    }else{
      soft=new Silver(W,H);
    }
  }
  layout(true);
}
function fallback(){
  const copy=canvas.cloneNode(false);
  canvas.replaceWith(copy);canvas=copy;gpu=null;quality=.74;
  ctx=canvas.getContext('2d',{alpha:false});
  resize();
}
function start(){
  let gl;
  try{
    gl=canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
    if(gl){
      gpu=new Light(gl);
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(event.target===canvas)fallback()});
      resize();
      return;
    }
  }catch(_){/* A software version of the same renderer is kept ready. */}
  fallback();
}
function draw(now){
  frameID=0;
  if(document.hidden||!currentView||hold){lastTime=0;return}
  const dt=lastTime?min(.08,(now-lastTime)*.001):0;
  if(playing&&lastTime&&dt>0){
    frames++;slow+=dt;
    if(frames===48){
      if(slow>2.35&&quality>.62)quality=max(.62,quality-.14);
      slow=0;frames=0;
    }
  }
  lastTime=now;
  let moving=false;
  if(playing)art.time+=dt*speed*.39;
  if(animateValues){
    const v=clamp((now-animateValues.start)/770,0,1),mix=.5-.5*cos(PI*v);
    for(let i=0;i<4;i++)art.values[i]=animateValues.from[i]*(1-mix)+animateValues.to[i]*mix;
    sync();
    if(v>=1)animateValues=null;
    moving=true;
  }
  for(let k of ['x','y','L','bx','by']){
    let d=view[k]-currentView[k];
    if(abs(d)>.12){
      currentView[k]+=d*(1-exp(-max(dt,.012)*16));
      moving=true;
    } else currentView[k]=view[k];
  }
  if(art.waves.length) {
    for(let w of art.waves){
      w.age+=dt;
      w.fade=min(1,w.age*11)*max(0,1-(w.age/2.9)**1.65);
    }
    art.waves=art.waves.filter(w=>w.age<2.9);
    moving=true;
  }
  if(dirty||playing||moving){
    const v=currentView,L=v.L*ratio,cx=v.x*ratio,cy=v.y*ratio;
    G.build(art,L,quality,v.bx*ratio,v.by*ratio);
    const light=brightness[art.id]/quality**.81;
    if(gpu) {
      try {gpu.draw(G,cx,cy,L,light)}
      catch(_){fallback();return}
    }else{
      let pixels=soft.draw(G,cx,cy,L,light);
      ctx.putImageData(new ImageData(pixels,soft.w,soft.h),0,0);
    }
    lastView={...v};
    dirty=false;
  }
  if(playing||moving)frameID=requestAnimationFrame(draw);
  else lastTime=0;
}
function playIcon(){
  let action=playing?'Pause':'Play';
  $('run').querySelector('use').setAttribute('href',playing?'#i-pause':'#i-play');
  $('run').setAttribute('aria-label',action);
  $('run').title=action+' (Space)';
}
function togglePlay(){playing=!playing;playIcon();lastTime=0;request()}
function showForm(id){
  hintOff();
  if(art.id===id){home();return}
  animateValues=null;art.waves.length=0;art=scenes[id];
  $('name').textContent=forms[id].name;
  for(let i=0;i<nav.length;i++)nav[i].setAttribute('aria-pressed',String(i===id));
  $('satellites').checked=art.satellites!==false;
  sync();
  if(!reduce&&canvas.animate)canvas.animate([{opacity:.43,transform:'scale(.982)'},{opacity:1,transform:'scale(1)'}],{duration:460,easing:'ease-out'});
  request();
}
function setTuning(on) {
  hintOff();tuning=on;
  $('panel').hidden=!on;
  $('edit').setAttribute('aria-expanded',String(on));
  room.classList.toggle('tuning',on);
  layout();
}
function setFocus(on){
  if(tuning)setTuning(false);
  fullscreen=on;room.classList.toggle('immersive',on);
  for(const hud of [header,footer])hud.inert=on;
  $('return').hidden=!on;
  if(on){tell(touch?'Tap to show controls':'Click to show controls');surface.focus({preventScroll:true});}
  else{$('notice').classList.remove('active');}
  layout();
}
function home(){
  art.cam=rotation(...forms[art.id].view);
  art.panX=art.panY=0;art.zoom=1;art.waves.length=0;
  request();
}
function reset(){
  animateValues=null;speed=1;
  const id=art.id;
  scenes[id]=scene(id);art=scenes[id];
  $('satellites').checked=true;sync();request();
}
function roll(){
  hintOff();
  const rand=()=>.035+Math.random()*.93;
  const to=[rand(),rand(),rand(),.22+.78*Math.random()];
  if(Math.abs(art.values[1]-to[1])<.31)to[1]=art.values[1]<.5?.9:.1;
  if(Math.abs(art.values[0]-to[0])<.21)to[0]=art.values[0]<.5?.88:.12;
  if(reduce){art.values=to;sync();}
  else animateValues={from:art.values.slice(),to,start:performance.now()};
  const die=$('mix').querySelector('svg');
  if(!reduce&&die.animate)die.animate([{transform:'rotate(0)'},{transform:'rotate(180deg)'}],{duration:490,easing:'ease-out'});
  request();
}
const sliders=[];
const speedToRatio=x=>x>.5?2**((x-.5)*4):2**((x-.5)*10);
const ratioToSpeed=x=>.5+Math.log2(x)/(x>1?4:10);
for(const [i,name] of ['Speed','Opening','Twist','Depth','Threads'].entries()){
  const line=document.createElement('label');
  line.className='row';
  line.innerHTML='<span>'+name+'</span><output></output><input aria-label="'+name+'" type="range" min="0" max="100" step="1">';
  const input=line.querySelector('input'),output=line.querySelector('output');
  input.id='tune'+i;output.setAttribute('for',input.id);
  sliders.push({input,output});
  input.addEventListener('input',()=>{
    if(i===0)speed=speedToRatio(+input.value/100);
    else{animateValues=null;art.values[i-1]=+input.value/100;}
    sync();request();
  });
  $('settings').appendChild(line);
}
function sync(){
  for(let i=0;i<sliders.length;i++){
    const {input,output}=sliders[i];
    const n=round((i===0?ratioToSpeed(speed):art.values[i-1])*100);
    input.value=n;input.style.setProperty('--v',n+'%');
    output.textContent=i===0?speed.toFixed(2)+'×':i===2?(n>50?'+':'')+(2*n-100)+'%':n+'%';
    input.setAttribute('aria-valuetext',output.textContent);
  }
}
$('satellites').onchange=()=>{art.satellites=$('satellites').checked;request()};
nav.forEach((button,i)=>button.onclick=()=>showForm(i));
$('run').onclick=togglePlay;
$('edit').onclick=()=>setTuning(!tuning);
$('close').onclick=()=>{setTuning(false);$('edit').focus({preventScroll:true})};
$('focus').onclick=()=>setFocus(true);
$('return').onclick=()=>setFocus(false);
$('reset').onclick=reset;$('mix').onclick=roll;
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeID);resizeID=requestAnimationFrame(resize)});
window.visualViewport?.addEventListener('resize',()=>{if(room.clientHeight!==cssH||room.clientWidth!==cssW)resize()});
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frameID);lastTime=frameID=0;
  if(!document.hidden){resize();request()}
});
// Gestures work in the same coordinate system as the optical projection.
const pointers=new Map();
let gesture=null,dragged=false,lastTap=0,prevTap={x:0,y:0};
const pos=e=>({x:e.clientX,y:e.clientY});
function pair(){
  const [a,b]=pointers.values();
  return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,r:max(8,hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(a.y-b.y,a.x-b.x)};
}
function zoom(f,x,y,dx=0,dy=0){
  const v=currentView,z=clamp(art.zoom*f,.38,8),g=z/art.zoom;
  const e=max(.1,z-.28);
  art.panX=clamp(art.panX*g+((x-v.x)*(1-g)+dx)/v.L,-e,e);
  art.panY=clamp(art.panY*g+((y-v.y)*(1-g)+dy)/v.L,-e,e);
  art.zoom=z;request();
}
function touchWater(x,y){
  const v=currentView;
  if(art.waves.length>=3)art.waves.shift();
  art.waves.push({x:(x-v.x)/v.L,y:(y-v.y)/v.L,age:.035,fade:0});
  request();
}
surface.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  hintOff();
  surface.setPointerCapture(e.pointerId);pointers.set(e.pointerId,pos(e));
  if(pointers.size>1){dragged=true;gesture=pair()}
  else{dragged=false;gesture=pos(e)}
};
surface.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const p=pos(e);pointers.set(e.pointerId,p);
  if(pointers.size===2){
    const g=pair();
    zoom(g.r/gesture.r,gesture.x,gesture.y,g.x-gesture.x,g.y-gesture.y);
    track(art,0,0,g.a-gesture.a);gesture=g;request();
  }else{
    const dx=p.x-gesture.x,dy=p.y-gesture.y;
    if(!dragged&&dx*dx+dy*dy<17)return;
    dragged=true;
    const rate=1.48/max(100,currentView.L);
    track(art,dx*rate,dy*rate);gesture=p;request();
  }
};
function release(e,aborted=false){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(pointers.size){gesture=[...pointers.values()][0];dragged=true;return}
  if(!dragged&&!aborted){
    const now=performance.now(),p=pos(e);
    if(fullscreen){setFocus(false);lastTap=0;return}
    if(lastTap&&now-lastTap<310&&hypot(p.x-prevTap.x,p.y-prevTap.y)<37){home();lastTap=0}
    else {touchWater(p.x,p.y);lastTap=now;prevTap=p}
  }
  gesture=null;
}
surface.onpointerup=e=>release(e);
surface.onpointercancel=surface.onlostpointercapture=e=>release(e,true);
surface.onwheel=e=>{
  e.preventDefault();hintOff();
  zoom(exp(-clamp(e.deltaY*(e.deltaMode===1?16:1),-160,160)*.0023),e.clientX,e.clientY);
};
surface.oncontextmenu=e=>e.preventDefault();
for(let event of ['gesturestart','gesturechange','gestureend'])surface.addEventListener(event,e=>e.preventDefault(),{passive:false});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||print.open||about.open||e.target.tagName==='INPUT'&&e.key!=='Escape')return;
  if(e.key===' '&&e.target.closest('button,a'))return;
  switch(e.key.toLowerCase()){
    case ' ':togglePlay();break;
    case 'f':setFocus(!fullscreen);break;
    case 'r':roll();break;
    case 't':if(!fullscreen)setTuning(!tuning);break;
    case 'escape':if(fullscreen)setFocus(false);else if(tuning)setTuning(false);break;
    case 'arrowright':case 'arrowleft':showForm((art.id+(e.key==='ArrowLeft'?4:1))%5);break;
    case '0':home();break;
    case '+':case '=':zoom(1.18,currentView.x,currentView.y);break;
    case '-':zoom(1/1.18,currentView.x,currentView.y);break;
    default:if(/^[1-5]$/.test(e.key))showForm(+e.key-1);else return;
  }
  e.preventDefault();
});
for(let dialog of [about,print]){
  for(let close of dialog.querySelectorAll('.close,.finish'))close.onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if(dialog===print){
      stamp++;shotFile=null;
      if(assetURL)URL.revokeObjectURL(assetURL);
      assetURL='';$('photo').removeAttribute('src');$('save').removeAttribute('href');
    }
    hold=false;lastTime=0;request();
  });
}
$('info').onclick=()=>{
  hold=true;
  $('detail').src=nav[art.id].querySelector('img').src;
  $('title').textContent=forms[art.id].name;
  $('caption').textContent=forms[art.id].description;
  about.showModal();
};
function offer(blob,id){
  if(!print.open||stamp!==id)return;
  if(!blob){$('frame').firstElementChild.textContent='Couldn’t render the still.';return}
  assetURL=URL.createObjectURL(blob);
  const name='Apsis-'+forms[art.id].name+'.png';
  $('photo').src=assetURL;$('photo').hidden=false;
  $('save').href=assetURL;$('save').download=name;$('save').hidden=false;
  $('saveTip').textContent=touch?'You can also touch and hold the image to save it.':'A full-resolution still with the controls removed.';
  if(navigator.canShare&&window.File){
    try{
      shotFile=new File([blob],name,{type:'image/png'});
      $('share').hidden=!navigator.canShare({files:[shotFile]});
    }catch(_){}
  }
}
$('share').onclick=async()=>{
  try{await navigator.share({files:[shotFile]})}
  catch(e){if(e.name!=='AbortError')$('saveTip').textContent='Choose Save PNG to keep this still.'}
};
$('camera').onclick=()=>{
  if(!lastView)return;
  hold=true;
  const id=++stamp;
  $('shot').textContent=forms[art.id].name;
  $('frame').firstElementChild.textContent='Developing…';
  $('save').hidden=$('share').hidden=$('photo').hidden=true;
  $('saveTip').textContent='Only the sculpture and sky appear in the image.';
  print.showModal();
  setTimeout(()=>{
    if(!print.open||stamp!==id)return;
    try{
      const aspect=clamp(cssW/cssH,.52,1.92);
      const w=round(min(2400,2400*aspect)),h=round(min(2400,2400/aspect)),v=lastView;
      const scale=.451*min(w/(v.bx/v.L),h/(v.by/v.L));
      const pc=document.createElement('canvas');pc.width=w;pc.height=h;
      const g=new Geometry();
      g.build(art,scale,quality,scale*v.bx/v.L,scale*v.by/v.L);
      const s=new Silver(w,h),pixels=s.draw(g,w*.5,h*.5,scale,brightness[art.id]/quality**.81);
      pc.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);
      pc.toBlob(blob=>{offer(blob,id);pc.width=pc.height=1},'image/png');
    }catch(_){offer(null,id)}
  },48);
};
sync();playIcon();start();
})();
