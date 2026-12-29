/* Apsis Lab | rendering, gestures and instrument panel */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const {scene,forms,track,rotation,Geometry,Light,Silver,clamp}=Apsis;
const {snapshot}=Collection;
const {min,max,abs,round,exp,hypot,cos,PI}=Math;
const room=$('room'),surface=$('surface'),nav=[...document.querySelectorAll('#gallery button')];
const about=$('about'),print=$('print'),header=document.querySelector('header'),footer=document.querySelector('footer');
const panel=$('panel'),settings=$('settings'),tabs=[...$('tabs').children];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
if(!touch){$('touch').textContent='Click to ripple';$('zoom').textContent='Scroll to zoom'}
const scenes=forms.map((f,id)=>scene(id)),G=new Geometry();
const histories=forms.map(()=>({past:[],future:[]}));
const brightness=[1.56,1.94,1.82,1.63,1.74];
const exposure=(s,q)=>brightness[s.id]*s.params.exposure*.01/q**.81;
let art=scenes[0],playing=!reduce,fullscreen=false,tuning=false,tab='Shape',evolving=false;
let change=null,editKey=null,stepCount=0,controls=new Map();
let canvas=$('space'),gpu=null,ctx=null,soft=null,quality=1;
let cssW=0,cssH=0,ratio=1,view=null,lastView=null,currentView=null;
let frameID=0,lastTime=0,dirty=true,slow=0,frames=0,hold=false;
let noticeTimer,resizeID,stamp=0,assetURL,shotFile,wasTuning=false;
const hintOff=()=>room.classList.add('explored');
const icon=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
function tell(s,ms=1800){
 clearTimeout(noticeTimer);const el=$('notice');
 el.textContent=s;el.classList.add('active');
 noticeTimer=setTimeout(()=>el.classList.remove('active'),ms);
}
function request(){
 dirty=true;
 if(!frameID&&!document.hidden&&!hold)frameID=requestAnimationFrame(draw);
}
function layout(now=false){
 const w=cssW,h=cssH,short=h<=540;
 let left=0,top=0,bottom=h,right=w;
 if(!fullscreen){
  top=header.getBoundingClientRect().bottom+(short?0:4);
  bottom=footer.getBoundingClientRect().top-(short?2:(room.classList.contains('explored')?10:43));
  if(tuning){
   const box=panel.getBoundingClientRect();
   if(w<=875&&(!short||w<=590)){
    if(short)top=1;
    else if(h<730)top=Math.max(2,top-12);
    bottom=box.top-7;
   }else{
    right=box.left-7;
    bottom=footer.getBoundingClientRect().top-9;
    if(short)top=8;
   }
  }
 }
 const wide=right-left,tall=max(75,bottom-top);
 const bx=wide*(fullscreen?.48:.465),by=tall*(fullscreen?.48:.465),L=min(bx,by);
 view={x:(right+left)*.5,y:(top+bottom)*.5,L,bx:min(bx,L*1.25),by:min(by,L*1.32)};
 if(now||!currentView||reduce)currentView={...view};
 request();
}
function resize(){
 const w=room.clientWidth,h=room.clientHeight;
 if(w<=0||h<=0)return;
 cssW=w;cssH=h;
 const ceiling=gpu?2440000:750000;
 ratio=min(max(devicePixelRatio,1.45),2.65,Math.sqrt(ceiling/(w*h)),3100/max(w,h));
 const W=round(w*ratio),H=round(h*ratio);
 if(canvas.width!==W||canvas.height!==H||(!soft&&!gpu)){
  canvas.width=W;canvas.height=H;
  if(gpu){try{gpu.resize(W,H)}catch(_){fallback();return}}
  else soft=new Silver(W,H);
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
 try{
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
  if(gl){
   gpu=new Light(gl);
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(event.target===canvas)fallback()});
   resize();return;
  }
 }catch(_){}
 fallback();
}
function draw(now){
 frameID=0;
 if(document.hidden||!currentView||hold){lastTime=0;return}
 const dt=lastTime?min(.12,Math.max(0,(now-lastTime)*.001)):0;lastTime=now;
 if(playing&&dt>0){
   frames++;slow+=dt;
   if(frames===42){
    if(slow>1.9&&quality>.56)quality=max(.56,quality-.13);
    if(slow<.9&&quality<(gpu?1:.74))quality=min(gpu?1:.74,quality+.055);
    slow=0;frames=0;
   }
 }
 let moving=false;
 if(playing)Lab.advance(art,dt);
 if(change&&(change.manual||playing)){
  change.progress=min(1,change.progress+dt/(change.manual?.72:art.params.period));
  const f=.5-.5*cos(PI*change.progress);
  for(const [k,to] of Object.entries(change.to)){
   if(k!==editKey&&!art.lock.includes(k))art.params[k]=change.from[k]+(to-change.from[k])*f;
  }
  if(tuning&&(++stepCount%3===0||change.progress===1))sync();
  if(change.progress>=1){
   change=null;
   if(evolving){remember();transition(false)}
  }
  moving=true;
 }
 for(const k of ['x','y','L','bx','by']){
  const d=view[k]-currentView[k];
  if(abs(d)>.12){currentView[k]+=d*(1-exp(-max(dt,.012)*16));moving=true}
  else currentView[k]=view[k];
 }
 if(art.waves.length){
  for(const w of art.waves){
   w.age+=dt;
   w.fade=min(1,w.age*11)*max(0,1-(w.age/2.9)**1.65);
  }
  art.waves=art.waves.filter(w=>w.age<2.9);
  moving=true;
 }
 if(dirty||playing||moving){
  const v=currentView,L=v.L*ratio,cx=v.x*ratio,cy=v.y*ratio;
  G.build(art,L,quality,v.bx*ratio,v.by*ratio);
  const light=exposure(art,quality);
  if(gpu){try{gpu.draw(G,cx,cy,L,light)}catch(_){fallback();return}}
  else{
   const pixels=soft.draw(G,cx,cy,L,light);
   ctx.putImageData(new ImageData(pixels,soft.w,soft.h),0,0);
  }
  lastView={...v};dirty=false;
 }
 if(playing||moving)frameID=requestAnimationFrame(draw);
 else lastTime=0;
}
function playIcon(){
 const action=playing?'Pause':'Play';
 $('run').querySelector('use').setAttribute('href',playing?'#i-pause':'#i-play');
 $('run').setAttribute('aria-label',action);
 $('run').title=action+' (Space)';
}
function togglePlay(){playing=!playing;playIcon();sync();lastTime=0;request()}
function historyButtons(){
 const h=histories[art.id];
 $('undo').disabled=!h.past.length;$('redo').disabled=!h.future.length;
}
function remember(){
 const h=histories[art.id];
 h.past.push(snapshot(art));if(h.past.length>50)h.past.shift();
 h.future.length=0;historyButtons();
}
function rewind(redo=false){
 const h=histories[art.id],stack=redo?h.future:h.past;
 if(!stack.length)return;
 (redo?h.past:h.future).push(snapshot(art));
 endEvolve();editKey=null;
 scenes[art.id]=art=stack.pop();sync();historyButtons();request();
}
function updateModel(){
 $('name').textContent=forms[art.id].name;
 for(let i=0;i<nav.length;i++)nav[i].setAttribute('aria-pressed',String(i===art.id));
 renderControls();layout();request();
}
function showForm(id){
 hintOff();
 if(art.id===id){home();return}
 endEvolve();art.waves.length=0;art=scenes[id];editKey=null;
 tab='Shape';updateModel();
 if(!reduce&&canvas.animate)canvas.animate([{opacity:.43,transform:'scale(.982)'},{opacity:1,transform:'scale(1)'}],{duration:420,easing:'ease-out'});
}
function setTuning(on){
 hintOff();tuning=on;panel.hidden=!on;
 const toggle=$('edit');toggle.setAttribute('aria-expanded',String(on));
 toggle.querySelector('span').textContent=on?'Done':'Tune';
 toggle.querySelector('use').setAttribute('href',on?'#i-check':'#i-adjust');
 toggle.setAttribute('aria-label',on?'Done':'Tune');
 room.classList.toggle('tuning',on);
 if(on)sync();
 layout();
}
function setFocus(on){
 if(on){wasTuning=tuning;if(tuning)setTuning(false)}
 fullscreen=on;room.classList.toggle('immersive',on);
 for(const hud of [header,footer])hud.inert=on;
 $('return').hidden=!on;
 if(on){tell(touch?'Tap to show controls':'Click to show controls');surface.focus({preventScroll:true})}
 else{$('notice').classList.remove('active');if(wasTuning)setTuning(true)}
 layout();
}
function home(){
 art.cam=rotation(...forms[art.id].view);art.angles=[0,0,0];
 art.panX=art.panY=0;art.zoom=1;art.waves.length=0;
 request();
}
function reset(){
 remember();endEvolve();editKey=null;
 const id=art.id;
 scenes[id]=scene(id);art=scenes[id];sync();request();tell('Restored '+forms[id].name);
}
function endEvolve(){change=null;evolving=false}
function transition(manual){
 const to=Lab.target(art,manual);
 if(!Object.keys(to).length){
   endEvolve();tell('Unlock a shape setting to vary it');sync();return;
 }
 for(const k of Object.keys(to)){
  // Counts change only on a deliberate roll. Morph the continuous terms.
  if(!Lab.lookup[art.id][k].drift||(manual&&reduce)){art.params[k]=to[k];delete to[k]}
 }
 change=Object.keys(to).length?{manual,to,from:{...art.params},progress:0}:null;
 if(evolving&&!change&&manual)transition(false);
 sync();request();
}
function toggleEvolve(){
 hintOff();
 if(evolving){endEvolve();tell('Evolution stopped')}
 else{
  remember();evolving=true;
  if(!playing){playing=true;lastTime=0;playIcon()}
  transition(false);
  if(evolving)tell('Evolving '+forms[art.id].name);
 }
 sync();request();
}
function roll(){
 hintOff();remember();transition(true);
 const die=$('mix').querySelector('svg');
 if(!reduce&&die.animate)die.animate([{transform:'rotate(0)'},{transform:'rotate(180deg)'}],{duration:490,easing:'ease-out'});
}
function setValue(f,value){
 if(change)delete change.to[f.key];
 art.params[f.key]=Lab.clean(f,value);
 if(f.key==='amount'&&evolving)transition(false);
 sync();request();
}
function lock(f){
 remember();
 const i=art.lock.indexOf(f.key);
 if(i>=0)art.lock.splice(i,1);
 else{art.lock.push(f.key);if(change)delete change.to[f.key]}
 if(evolving&&!Lab.shapes[art.id].some(d=>d.drift&&!art.lock.includes(d.key)))endEvolve();
 sync();request();
}
function slider(f,parent){
 if(f.key==='orbits'){
  const row=document.createElement('label');row.className='toggle';
  row.innerHTML='<input id="orbits" type="checkbox"><span>Show trails</span><span class="switch" aria-hidden="true"></span>';
  parent.append(row);const input=row.querySelector('input');
  input.onchange=()=>{remember();setValue(f,+input.checked)};
  controls.set(f.key,{input,f});return;
 }
 const canLock=tab==='Shape'&&f.key!=='threads';
 const row=document.createElement('div');row.className='row';
 row.innerHTML='<label for="p-'+f.key+'">'+f.label+'</label><button class="value" aria-label="Reset '+f.label+'" title="Restore '+f.label+'"></button>'+
   (canLock?'<button class="lock"></button>':'')+'<input type="range" id="p-'+f.key+'" aria-label="'+f.label+'">';
 const input=row.querySelector('input'),value=row.querySelector('.value'),pin=row.querySelector('.lock');
 input.min=f.min;input.max=f.max;input.step=f.step;
 input.oninput=()=>{
   if(editKey!==f.key){remember();editKey=f.key}
   setValue(f,+input.value);
 };
 input.onpointerdown=()=>{if(change)delete change.to[f.key]};
 input.onchange=input.onblur=input.onpointercancel=input.onpointerup=()=>{editKey=null};
 value.onclick=()=>{remember();setValue(f,f.start)};
 if(pin)pin.onclick=()=>lock(f);
 parent.append(row);controls.set(f.key,{input,value,pin,f,row});
}
function renderControls(){
 controls.clear();settings.replaceChildren();settings.setAttribute('aria-labelledby','tab'+tab);
 for(const el of tabs){const on=el.textContent===tab;el.setAttribute('aria-selected',on);el.tabIndex=on?0:-1}
 for(const g of Lab.setups[art.id][tab]){
  const section=document.createElement('div');section.className='group';
  const heading=document.createElement('h4');heading.textContent=g.name;section.append(heading);settings.append(section);
  if(tab==='Evolve'){
   section.insertAdjacentHTML('beforeend','<button class="pill wide" id="evolve"></button><div class="track"><i id="progress"></i></div>');
   $('evolve').onclick=toggleEvolve;
  }
  for(const f of g.items)slider(f,section);
 }
 if(tab==='Shape')settings.insertAdjacentHTML('beforeend','<p class="guide">Lock a setting to keep it through variations. Tap any value to reset it.</p>');
 if(tab==='Motion'){
  settings.insertAdjacentHTML('beforeend','<button class="wide pill outline" id="recenter">Recenter view</button><p class="guide">Spin follows playback. Rotate changes the angle even while paused. Negative rates reverse direction.</p>');
  $('recenter').onclick=()=>{remember();home()};
 }
 if(tab==='Evolve'){
  settings.insertAdjacentHTML('beforeend','<p>Let the shape move between variations. Lock settings in Shape to keep them fixed. The die also changes whole counts like petals.</p><button class="wide pill outline" id="next">'+icon('mix')+'New variation</button><button class="flat" id="unlock">Unlock all</button>');
  $('next').onclick=roll;
  $('unlock').onclick=()=>{remember();art.lock=[];sync()};
 }
 settings.scrollTop=0;sync();historyButtons();
}
function sync(){
 const p=art.params;
 for(const [key,c] of controls){
   const {f,input,value,pin,row}=c,n=p[key];
   if(key==='orbits'){input.checked=!!n;continue}
   if(editKey!==key)input.value=n;
   const val=Lab.format(f,n);
   if(value.textContent!==val){
    value.textContent=val;
    input.style.setProperty('--v',(n-f.min)*100/(f.max-f.min)+'%');
    input.setAttribute('aria-valuetext',val);
   }
   if(['orbitSize','slant','trail','orbitSpeed'].includes(key))row.hidden=!p.orbits;
   if(pin){
    const pinned=art.lock.includes(key);
    if(pin.getAttribute('aria-pressed')!==String(pinned)){
     pin.innerHTML=icon(pinned?'lock':'open');pin.setAttribute('aria-pressed',pinned);
     pin.title=(pinned?'Unlock ':'Lock ')+f.label;pin.setAttribute('aria-label',pin.title);
    }
   }
 }
 $('evolveQuick').setAttribute('aria-pressed',evolving);
 $('tabEvolve').toggleAttribute('data-live',evolving);
 const btn=$('evolve');
 if(btn){
  const label=evolving?(playing?'Stop evolving':'Stop evolving · paused'):'Start evolving';
  if(btn.textContent!==label)btn.innerHTML=icon('evolve')+label;
  btn.classList.toggle('changing',evolving);
  $('progress').style.transform='scaleX('+(change?.progress||0)+')';
  $('unlock').hidden=!art.lock.length;
 }
}
tabs.forEach((b,i)=>{
 b.onclick=()=>{tab=b.textContent;renderControls()};
 b.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.stopPropagation();e.preventDefault();
  const next=tabs[(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
  next.click();next.focus();
 };
});
nav.forEach((button,i)=>button.onclick=()=>showForm(i));
$('run').onclick=togglePlay;
$('edit').onclick=()=>setTuning(!tuning);
$('focus').onclick=()=>setFocus(true);
$('return').onclick=()=>setFocus(false);
$('reset').onclick=reset;$('mix').onclick=roll;
$('undo').onclick=()=>rewind();$('redo').onclick=()=>rewind(true);
$('evolveQuick').onclick=toggleEvolve;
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
 if(e.altKey||hold||e.target.tagName==='INPUT'&&e.key!=='Escape')return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){rewind(e.shiftKey);e.preventDefault();return}
 if(e.ctrlKey||e.metaKey||e.key===' '&&e.target.closest('button,a'))return;
 switch(e.key.toLowerCase()){
  case ' ':togglePlay();break;
  case 'f':setFocus(!fullscreen);break;
  case 'e':toggleEvolve();break;
  case 'r':roll();break;
  case 't':if(!fullscreen)setTuning(!tuning);break;
  case 's':openCollection();break;
  case 'escape':if(fullscreen)setFocus(false);else if(tuning)setTuning(false);break;
  case 'arrowright':case 'arrowleft':showForm((art.id+(e.key==='ArrowLeft'?4:1))%5);break;
  case '0':home();break;
  case '+':case '=':zoom(1.18,currentView.x,currentView.y);break;
  case '-':zoom(1/1.18,currentView.x,currentView.y);break;
  default:if(/^[1-5]$/.test(e.key))showForm(+e.key-1);else return;
 }
 e.preventDefault();
});
let thumbRenderer=null;
function thumbnail(s){
 const w=180,L=w*.44,q=.74;
 if(!thumbRenderer)thumbRenderer=new Silver(w,w);
 const c=document.createElement('canvas');
 c.width=w;c.height=w;
 G.build(s,L,q,L,L);
 const px=thumbRenderer.draw(G,w/2,w/2,L,exposure(s,q));
 c.getContext('2d').putImageData(new ImageData(px,w,w),0,0);
 return c.toDataURL('image/png');
}
const openCollection=Collection.install({
 get:()=>art,render:thumbnail,hold:()=>{hold=true},tell,
 load:s=>{
  endEvolve();editKey=null;playing=false;playIcon();
  art=scenes[s.id];remember();
  art=scenes[s.id]=s;tab='Shape';hintOff();updateModel();
 }
});
for(let dialog of [about,print,$('collection')]){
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
  $('frame').firstElementChild.textContent='';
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
      g.build(art,scale,1,scale*v.bx/v.L,scale*v.by/v.L);
      const s=new Silver(w,h),pixels=s.draw(g,w*.5,h*.5,scale,exposure(art,1));
      pc.getContext('2d').putImageData(new ImageData(pixels,w,h),0,0);
      pc.toBlob(blob=>{offer(blob,id);pc.width=pc.height=1},'image/png');
    }catch(_){offer(null,id)}
  },48);
};
renderControls();playIcon();if(room.clientWidth>=1110&&room.clientHeight>610)setTuning(true);start();
})();
