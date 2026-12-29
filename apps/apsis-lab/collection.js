/* A saved design includes the view, exact point in time and all shape controls.
   Transient ripples and the current random destination are deliberately ephemeral. */
(function(root){
'use strict';
const key='apsis.lab.collection.1';
const scalar=['time','clockA','clockB','satTime','zoom','panX','panY'];
function snapshot(art){
 const copy={id:art.id,params:{...art.params},lock:Lab.shapes[art.id].map(f=>f.key).filter(k=>art.lock.includes(k)),cam:[...art.cam],angles:[...art.angles],waves:[]};
 for(const k of scalar)copy[k]=art[k];
 return copy;
}
function restore(raw){
 if(!raw||!Number.isInteger(raw.id)||!Lab.fields[raw.id]||!raw.params)throw Error('Missing model');
 const id=raw.id,st=Apsis.scene(id);
 for(const f of Lab.fields[id]){
   const n=raw.params[f.key];
   if(n===undefined)continue;
   if(!Number.isFinite(n)||n<f.min-1e-6||n>f.max+1e-6)throw Error('Invalid setting');
   st.params[f.key]=(f.drift>0)?Apsis.clamp(n,f.min,f.max):Lab.clean(f,n);
 }
 for(const k of scalar){
   if(!Number.isFinite(raw[k])||Math.abs(raw[k])>1e8)throw Error('Invalid timing or view');
   st[k]=raw[k];
 }
 if(st.zoom<.38||st.zoom>8||Math.abs(st.panX)>8||Math.abs(st.panY)>8)throw Error('Invalid zoom');
 for(const k of ['angles','cam']){
   if(!Array.isArray(raw[k])||raw[k].length!==(k==='cam'?9:3)||!raw[k].every(v=>Number.isFinite(v)&&Math.abs(v)<=(k==='cam'?1.01:361)))throw Error('Invalid orientation');
   st[k]=raw[k].slice();
 }
 for(let n=0;n<9;n+=3){
  if(Math.abs(Math.hypot(...st.cam.slice(n,n+3))-1)>.04)throw Error('Invalid camera');
 }
 st.lock=Lab.shapes[id].map(f=>f.key).filter(k=>Array.isArray(raw.lock)&&raw.lock.includes(k));
 return snapshot(st);
}
function decode(s){
 const obj=JSON.parse(s);
 if(!obj||obj.apsis!==1||!Array.isArray(obj.designs)||obj.designs.length>1000)throw Error('Unrecognized file');
 return obj.designs.map(d=>{
   if(typeof d.name!=='string'||!d.name.trim())throw Error('Name missing');
   return {name:d.name.trim().slice(0,48),state:restore(d.state)};
 });
}
const encode=list=>JSON.stringify({apsis:1,designs:list});
function merge(current,incoming){
 const known=new Set(current.map(x=>JSON.stringify(x)));
 const next=[];
 for(const item of incoming){
  const v=JSON.stringify(item);
  if(!known.has(v)){known.add(v);next.push(item)}
 }
 return [...next,...current];
}
function install({get,load,render,hold,tell}){
 const $=id=>document.getElementById(id);
 const dialog=$('collection'),msg=$('storeMsg'),list=$('savedList'),input=$('designName');
 const message='Saved in this browser. Export a copy to keep your designs.';
 const localOnly='Storage is unavailable. Export before closing this page.';
 const previews=new WeakMap();
 let designs=[],current,persistent=true,observer=null,confirmTimer=null;
 try{
  const json=localStorage.getItem(key);
  if(json)designs=decode(json);
 }catch(_){persistent=false}
 function commit(next){
  if(next.length>1000){msg.textContent='Export or remove a design before adding more.';return false}
  if(persistent){
   try{localStorage.setItem(key,encode(next))}
   catch(_){persistent=false}
  }
  designs=next;rows();return true;
 }
 function rows(){
  clearTimeout(confirmTimer);observer?.disconnect();
  list.replaceChildren();$('exportDesigns').disabled=!designs.length;
  const queue=new Map();
  function paint(img){
   const item=queue.get(img);if(!item)return;
   if(!previews.has(item))previews.set(item,render(item.state));
   img.src=previews.get(item);queue.delete(img);
  }
  if('IntersectionObserver' in window)observer=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting){paint(e.target);observer?.unobserve(e.target)}
  },{root:list,rootMargin:'100px'});
  designs.forEach((item,index)=>{
   const row=document.createElement('div');row.className='entry';
   row.innerHTML='<button class="loadDesign"><img class="savedArt" width="70" height="70" alt=""><div><span></span><small></small></div></button><button class="delete"><svg><use href="#i-delete"/></svg></button>';
   const img=row.querySelector('img'),del=row.querySelector('.delete');
   const model=Apsis.forms[item.state.id];
   row.querySelector('span').textContent=item.name;
   row.querySelector('small').textContent=model.name;
   row.querySelector('.loadDesign').onclick=()=>{dialog.close();load(snapshot(item.state));tell('Opened paused · Play to resume')};
   del.setAttribute('aria-label','Delete '+item.name);
   del.onclick=()=>{
    if(!del.dataset.ask){
      clearTimeout(confirmTimer);
      for(const b of list.querySelectorAll('[data-ask]')){delete b.dataset.ask;b.innerHTML='<svg><use href="#i-delete"/></svg>'}
      del.dataset.ask='1';del.textContent='Delete?';
      confirmTimer=setTimeout(()=>{del.innerHTML='<svg><use href="#i-delete"/></svg>';delete del.dataset.ask},4000);
      return;
    }
    commit(designs.filter((_,i)=>i!==index));msg.textContent=persistent?'Design deleted.':localOnly;
   };
   list.append(row);queue.set(img,item);
   if(observer)observer.observe(img);else paint(img);
  });
 }
 function suggest(){
   const base=Apsis.forms[current.id].name;
   let n=1;
   while(designs.some(d=>d.name===base+' '+n))n++;
   input.value=base+' '+n;
 }
 function open(){
  hold();current=snapshot(get());
  suggest();msg.textContent=persistent?message:localOnly;
  dialog.showModal();
  $('thumb').src=render(current);rows();list.scrollTop=0;
 }
 for(const study of Apsis.studies){
  const button=document.createElement('button'),img=document.createElement('img');
  const label=document.createElement('span');
  label.textContent=study.name;img.src=study.icon;img.alt='';
  button.append(img,label);
  button.title=study.name+' · '+Apsis.forms[study.state.id].name;
  button.setAttribute('aria-label','Open '+button.title);
  button.onclick=()=>{dialog.close();load(snapshot(study.state));tell(study.name+' · Play to animate')};
  $('studies').append(button);
 }
 $('library').onclick=$('store').onclick=open;
 dialog.addEventListener('close',()=>{observer?.disconnect();clearTimeout(confirmTimer)});
 input.addEventListener('focus',()=>input.select());
 $('saveDesign').onsubmit=e=>{
   e.preventDefault();const name=input.value.trim();
   if(!name){input.focus();msg.textContent='Give the sculpture a name.';return}
   const item={name,state:current};
   previews.set(item,$('thumb').src);
   if(commit([item,...designs])){
    msg.textContent=persistent?'Saved “'+name+'” in this browser.':localOnly;
    suggest();list.scrollTop=0;input.blur();
   }
 };
 $('exportDesigns').onclick=()=>{
   const url=URL.createObjectURL(new Blob([encode(designs)],{type:'application/json'}));
   const a=document.createElement('a');a.download='Apsis-collection.json';a.href=url;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
 };
 $('importDesigns').onclick=()=>$('fileData').click();
 $('fileData').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   e.target.value='';
   try{
    if(f.size>4000000)throw Error('Too large');
    const next=merge(designs,decode(await f.text())),n=next.length-designs.length;
    if(!n){msg.textContent='No new designs in this file.';return}
    if(commit(next)){msg.textContent=persistent?'Imported '+n+' design'+(n===1?'':'s')+'.':localOnly;suggest();list.scrollTop=0}
   }catch(_){msg.textContent='Choose an Apsis collection JSON file. Your designs are unchanged.'}
 };
 return open;
}
root.Collection={snapshot,restore,encode,decode,merge,install};
})(globalThis);
