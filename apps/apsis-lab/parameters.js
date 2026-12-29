/* Apsis Lab | All dimensions use the same local units as the source curves. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function range(key,label,min,max,start,step=1,unit='',drift=0){
  return {key,label,min,max,start,step,unit,drift};
}
const group=(name,...items)=>({name,items});
const pct=(k,l,v,max=100,d=.7)=>range(k,l,0,max,v,1,'%',d);
const count=(k,l,v,max=12)=>range(k,l,1,max,v,1,'',0);
const twist=v=>range('twist','Twist',-100,100,v,1,'%',.94);
const depth=v=>pct('depth','Depth',v,150,.64);
const opening=(v,name='Opening')=>pct('opening',name,v);
const angle=(key,label,value=0,d=.72)=>range(key,label,-180,180,value,1,'°',d);
const specific=[
 [
  group('Contour',count('lobes','Lobes',3),opening(48),twist(4),depth(55)),
  group('Twin orbits',range('opposition','Orbit angle',0,360,180,1,'°',.6),
    pct('secondSize','Second wave',87,150),pct('width','Band width',100,290),pct('fold','Vertical fold',85,180)),
  group('Ripples',count('waves','Ripples',2),pct('amplitude','Ripple height',12,53),
    pct('shear','Shear',18,85),angle('phase','Phase'))
 ],
 [
  group('Contour',count('lobes','Flutes',3),opening(33,'Waist'),twist(14),depth(60)),
  group('Profile',range('height','Height',.35,2.4,1.35,.01,'',.65),
    range('taper','Taper',.86,3.8,1.25,.01,'',.66),pct('gap','Throat gap',7,70),
    range('bend','Bend',-.75,.75,.222,.001,'',.6)),
  group('Rims',pct('amplitude','Fluting',23,68),count('waves','Cross folds',2),
    range('cross','Cross wave',0,.4,.074,.001,'',.64),angle('phase','Phase'))
 ],
 [
  group('Contour',count('petals','Petals',5,18),count('wind','Windings',1,7),
    opening(39),twist(18),depth(52)),
  group('Orbits',range('outer','Outer radius',.52,2.3,1.47,.01,'',.57),
    range('inner','Inner radius',.3,1.62,.8,.01,'',.64),
    pct('core','Inner layer',100,190),angle('phase','Phase')),
  group('Petals',pct('arch','Arch height',28,110),pct('sway','Side bend',15,95),
    range('scallop','Rim ripple',0,.35,.036,.001,'',.6))
 ],
 [
  group('Contour',count('lobes','Folds',2),opening(55,'Separation'),twist(-2),depth(57)),
  group('Rings',range('radius','Radius',.25,1.5,.758,.001,'',.59),
    range('amplitude','Fold size',.04,.8,.296,.001,'',.65),
    range('fan','Fold spread',.2,6.28,2.69,.01,' rad',.75),
    range('offset','Axis offset',-.7,.7,.13,.01,'',.68)),
  group('Interweave',angle('phase','Twin phase'),range('tilt','Ring tilt',-.9,1.3,.47,.01,' rad',.82),
    pct('lean','Edge tilt',47,158),pct('cross','Cross wave',14,63))
 ],
 [
  group('Contour',range('turns','Turns',.25,9,2.622,.001,'',.66),
    range('decay','Contraction',.1,5.6,2.3312,.0001,'',.67),
    count('waves','Wave count',4,15),depth(62)),
  group('Shell',range('thickness','Shell width',.06,.96,.417,.001,'',.66),
    pct('amplitude','Wave height',22,90),range('ridge','Ridges',0,.42,.073,.001,'',.62),
    range('curl','Curl',-.62,.95,.32,.01,'',.82)),
  group('Spiral',range('flare','Flare',-6,9,2.8,.1,' rad',.72),
    range('lift','Coil lift',-1.6,1.6,.53,.01,'',.65),angle('phase','Phase'),
    range('waveSpacing','Wave spacing',0,7,2.56,.01,' rad',.67))
 ]
];
function sections(id){
 const freq=['Orbit rate','Flute rate','Outer rate','Fold rate','Coil rate'][id];
 const second=['Ripple rate','Cross rate','Inner rate','Tilt rate','Ripple rate'][id];
 const spin=(k,n,v)=>range(k,'Spin '+n,-32,32,v,.1,'°/s');
 const pan=(k,n)=>angle(k,'Rotate '+n,0,0);
 const period=range('period','Transition',2,90,16,1,' s');
 const density=[77,75,82,66,69][id];
 const strength=[1.25,1.7,0,1.3,1.47][id];
 return {
  Shape:[...specific[id],group('Thread spacing',range('packing','Edge bias',-6,8,strength,.01,'',.52),
    pct('threads','Threads',density,100,0))],
  Motion:[
   group('Time',range('speed','Speed',0,100,50),range('rate',freq,-4,4,1,.05,'×'),
     range('otherRate',second,-4,4,1,.05,'×')),
   group('Rotation',spin('spinX','X',0),spin('spinY','Y',0),spin('spinZ','Z',id===1?0:4.7)),
   group('Orientation',pan('x','X'),pan('y','Y'),pan('z','Z'),range('perspective','Perspective',0,25,11.5,.1,'%')),
   group('Satellites',range('orbitSpeed','Trail rate',-5,5,1,.05,'×'))
  ],
  Light:[
   group('Filaments',range('exposure','Brightness',12,245,100,1,'%'),pct('halo','Glow',100,400,0),
     pct('contrast','Depth shading',100,200,0),pct('dust','Particles',100,300,0),pct('sky','Stars',100,400,0)),
   group('Satellite trails',range('orbits','Show trails',0,1,1),
     range('orbitSize','Orbit size',30,160,100,1,'%'),range('slant','Orbit tilt',-90,90,0,1,'°'),
     range('trail','Trail length',4,100,100,1,'%'))
  ],
  Evolve:[group('Evolution',period,range('amount','Variation',5,100,65,1,'%'))]
 };
}
const setups=specific.map((_,i)=>sections(i));
const fields=setups.map(tabs=>Object.values(tabs).flatMap(groups=>groups.flatMap(g=>g.items)));
const lookup=fields.map(list=>Object.fromEntries(list.map(f=>[f.key,f])));
const shapes=setups.map(tabs=>tabs.Shape.flatMap(g=>g.items).filter(f=>f.key!=='threads'));
const values=i=>Object.fromEntries(fields[i].map(f=>[f.key,f.start]));
const speed=n=>n<=50?2**((n-50)/10):2**((n-50)/25);
function clean(f,n){
 if(!Number.isFinite(n))return f.start;
 return +clamp(f.min+Math.round((n-f.min)/f.step)*f.step,f.min,f.max).toFixed(5);
}
function format(f,n){
 if(f.key==='speed')return speed(n).toFixed(2)+'×';
 return +clean(f,n).toFixed(f.step<.01?3:f.step<1?2:1)+f.unit;
}
function makeState(id){
  return {params:values(id),lock:[],angles:[0,0,0],clockA:0,clockB:0,satTime:0};
}
// Only a model's shape is varied. Locked controls, the camera, light and timing stay put.
function target(state,manual,random=Math.random){
 const p=state.params,out={},m=p.amount*.01;
 for(const f of shapes[state.id]){
  if(state.lock.includes(f.key)||(!manual&&!f.drift))continue;
  const x=p[f.key],span=f.max-f.min;
  if(!f.drift){
   const count=1+Math.floor(random()*Math.max(1,Math.floor(span*m*.65)));
   const dir=random()<.5?1:-1;
   let y=x+count*dir;
   if(y>f.max||y<f.min)y=x-count*dir;
   out[f.key]=clean(f,y);
  }else{
   const dist=span*m*f.drift*(.28+random()*.72);
   const v=(x-f.min)/span;
   let sign=random()<(v<.18?.8:v>.82?.2:.5)?1:-1;
   if((sign===1?f.max-x:x-f.min)<dist*.55)sign*=-1;
   out[f.key]=clean(f,x+sign*dist);
  }
  if(out[f.key]===x)delete out[f.key];
 }
 return out;
}
function advance(st,seconds){
 const p=st.params, dt=seconds*speed(p.speed),t=dt*.39;
 st.time+=t;
 st.clockA+=t*p.rate;st.clockB+=t*p.otherRate;st.satTime+=t*p.orbitSpeed;
 st.angles[0]=(st.angles[0]+dt*p.spinX)%360;
 st.angles[1]=(st.angles[1]+dt*p.spinY)%360;
 st.angles[2]=(st.angles[2]+dt*p.spinZ)%360;
}
root.Lab={fields,lookup,values,makeState,shapes,setups,format,clean,target,advance,speed};
})(globalThis);
