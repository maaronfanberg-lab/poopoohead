const fs=require('fs'),vm=require('vm'),{execFileSync}=require('child_process');
const page=fs.readFileSync(process.argv[2]||'../../apps/living-field.html','utf8');
const code=page.match(/<script id="worker-code" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const context=vm.createContext({self:{},console});vm.runInContext(code,context);
const {Lab,DATA}=vm.runInContext('({Lab,DATA})',context);
const results=[];
function wav(pair,sr,path){let n=pair[0].length,b=Buffer.alloc(44+4*n);b.write('RIFF',0);b.writeUInt32LE(36+4*n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(4*n,40);let ix=44;for(let j=0;j<n;j++)for(const a of pair){b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,a[j]))*32767),ix);ix+=2}fs.writeFileSync(path,b)}
for(const g of DATA.presets){const I=Lab.irSpectra(Lab.ir(g));for(const seed of [101,303,404,405]){const R=Lab.render(g,seed,I);for(const [mode,p] of [['field',R.field],['texture',R.direct]]){let sum=0,mono=0,ls=0,rs=0,lr=0,peak=0;for(let i=0;i<p[0].length;i++){let l=p[0][i],r=p[1][i];sum+=(l*l+r*r)*.5;mono+=((l+r)*.5)**2;ls+=l*l;rs+=r*r;lr+=l*r;peak=Math.max(peak,Math.abs(l),Math.abs(r));}const name='screen-'+g.id+'-'+seed+'-'+mode+'.wav';wav(p,R.sr,name);const x={world:g.id,seed,mode,mono_rms_loss_db:10*Math.log10(mono/sum),zero_lag_channel_correlation:lr/Math.sqrt(ls*rs),rms_dbfs:10*Math.log10(sum/p[0].length),sample_peak_dbfs:20*Math.log10(peak),file:name};results.push(x);}}}
for(const row of results){
  const e=require('child_process').spawnSync('ffmpeg',['-hide_banner','-nostats','-i',row.file,'-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'});
  if(e.status!==0)throw Error('ffmpeg measurement failed');
  const text=e.stderr.split('Summary:').pop(),a=text.match(/I:\s*([-\d.]+) LUFS/),b=text.match(/Peak:\s*([-\d.]+) dBFS/);
  row.integrated_lufs=a?+a[1]:null;row.estimated_true_peak_dbtp=b?+b[1]:null;
  fs.unlinkSync(row.file);delete row.file;
}
fs.writeFileSync('app-buffer-screen.json',JSON.stringify({method:'Exact JS app buffers from fixed seeds; mono loss from float buffers; loudness and true-peak estimates from FFmpeg ebur128 on 16-bit PCM. Not a physical device test.',ffmpeg:execFileSync('ffmpeg',['-version'],{encoding:'utf8'}).split('\n')[0],results},null,2)+'\n');
