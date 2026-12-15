const defEm=()=>{const o={sync:0,div:4,snap:0,align:0,atk:0};EMP.forEach(d=>o[d[0]]=d[5]);return o};
const defMod=()=>({src:0,t:'cut',e:4,sp:.2,sz:.3,ph:0,uni:0,a:.5,r:1});
function defPatch(){const p={em:[0,1,2,3].map(defEm),v:{type:0},fx:{dlPong:1,dlSync:0,dlDiv:4},mods:Array.from({length:10},defMod),tv:Array(8).fill(.8),tt:Array(8).fill(0),bpm:80,root:0,sc:'Major',scale:[0,2,4,5,7,9,11],set:'moon',cells:Array(64).fill(0),lanes:[],lb:4,ld:1,ls:0,lm:.5,lq:1};
  VP.forEach(d=>p.v[d[0]]=d[5]);FXP.forEach(d=>p.fx[d[0]]=d[5]);return p}
