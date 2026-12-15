class Pigment extends AudioWorkletProcessor{constructor(){super();const E=this.E=makeEngine(sampleRate,(Date.now()%1e9)|0);this.n=0;this.busy=0;this.t0=Date.now();this.cap=512;this.hot=0;E.setCap(512);
  this.port.onmessage=({data:m})=>{if(m.patch)E.setPatch(m.patch);if(m.cells)E.setCells(m.cells);if(m.on)E.noteOn(m.on[0],m.on[1],m.on[2]);if('off' in m)E.noteOff(m.off);if(m.panic)E.panic();if(m.track)E.setTrack(m.track.i,m.track);
    if('tape' in m)E.setTape(m.tape);if(m.tg)E.tapeGain(m.tg[0],m.tg[1]);if(m.rec)E.startRec(m.rec);if(m.recStop)this.finish()}}
  finish(){const r=this.E.stopRec();if(r){const L=r.L.slice(),R=r.R.slice();this.port.postMessage({rec:{L,R,sr:sampleRate}},[L.buffer,R.buffer])}}
  process(i,o){const a=o[0][0],b=o[0][1]||a,s=Date.now();for(let k=0;k+128<=a.length;k+=128)this.E.block(a.subarray(k,k+128),b.subarray(k,k+128));this.busy+=Date.now()-s;
    if(this.E.recDone())this.finish();
    if(++this.n%12===0){const ev=this.E.events(),st=this.E.stats();if(this.n%372===0){const w=372*128/sampleRate*1000,l=this.busy/w;this.load=l;this.busy=0;if(l>.72){this.cap=Math.max(96,this.cap*.75|0);this.hot=2}else if(l<.45&&this.cap<512){if(this.hot>0)this.hot--;else this.cap=Math.min(512,this.cap+24)}this.E.setCap(this.cap)}
      st.load=this.load||0;st.rp=this.E.recPos();this.port.postMessage({ev,st},[ev.buffer])}return true}}
registerProcessor('pigment',Pigment);
