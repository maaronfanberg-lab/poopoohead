import time,json,random,struct,math,sys
from playwright.sync_api import sync_playwright
P=F=0
def ok(n,c,d=''):
    global P,F
    if c:P+=1
    else:F+=1
    print(('pass ' if c else 'FAIL ')+n+(f'  [{d}]' if d!='' else ''))
CH='/usr/bin/google-chrome';AR=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--no-sandbox','--autoplay-policy=no-user-gesture-required']
def dump(pg):
    return pg.evaluate('''()=>new Promise(r=>{const o=node.port.onmessage;node.port.onmessage=e=>{if(e.data.t==='dump'){node.port.onmessage=o;r(e.data.S)}else o(e)};post({t:'dump'})})''')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=AR)
    c=b.new_context(viewport={'width':375,'height':667},device_scale_factor=2,is_mobile=True,has_touch=True);pg=c.new_page();err=[]
    pg.on('pageerror',lambda e:err.append(str(e)))
    U='http://localhost:8791/scatter.html'
    pg.goto(U);pg.wait_for_function('Object.keys(pat).length>=8');time.sleep(.6)
    # every action wired
    miss=pg.evaluate('''()=>{const m=new Set();for(const t of Object.keys(V))for(const x of(t==='Mix'?['DL1','DL2','RVB','B','MST','MIC','TRP','HGR','TX1','TX2']:t==='Beat'?[0,1,2,3,4,5]:t==='Sound'?[...Array(15).keys()]:t==='Patch'?[...FXN,...PIN]:[0])){U.tab=t;if(t==='Mix')U.m=x;if(t==='Beat')U.q=x;if(t==='Sound')U.i=x;if(t==='Patch')U.n=x;render();document.querySelectorAll('[data-a]').forEach(e=>{if(!ACT[e.dataset.a.split('.')[0]])m.add('a:'+e.dataset.a)});document.querySelectorAll('[data-rep]').forEach(e=>{if(!STEP[e.dataset.rep.split('.')[0]])m.add('r:'+e.dataset.rep)});const w=innerWidth;document.querySelectorAll('button,.st>span,.kn b,.kn i,.nm').forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&(q.right>w+.5||q.left<-.5))m.add(t+' '+x+' off-screen '+e.textContent.slice(0,16));if(e.scrollWidth>e.clientWidth+1&&!e.classList.contains('nm')&&e.clientWidth&&getComputedStyle(e).display!=='inline')m.add(t+' '+x+' clipped '+e.textContent.slice(0,24))})}return[...m]}''')
    ok('every button on every screen is wired, on-screen and unclipped',not miss,'; '.join(miss[:8]))
    # knobs on screen vs schema
    seen=pg.evaluate('''()=>{const s=new Set();const go=()=>{render();document.querySelectorAll('[data-kn]').forEach(e=>s.add(e.dataset.kn))};U.tab='Sound';for(let i=0;i<15;i++){U.i=i;for(const m of[0,1,2]){if('mode'in S.m['I'+i])S.m['I'+i].mode=m;go()}if('mode'in S.m['I'+i])S.m['I'+i].mode=0}U.tab='Patch';for(const f of FXN){U.n=f;go()}U.tab='Mix';for(const m of['DL1','DL2','RVB','MST','MIC','HGR','TX1','TX2']){U.m=m;go()}const all=[];for(const m in DEFS)if(!/^B\\d$/.test(m))for(const d of DEFS[m])all.push(m+'.'+d.k);return[all.length,all.filter(k=>!s.has(k))]}''')
    ok('every engine knob has a control on screen',not seen[1],f'{seen[0]} knobs, missing {seen[1][:5]}')
    pg.evaluate("U.tab='Beat';U.q=0;U.i=3;U.n='FLT';U.m='DL1';render()")
    pg.tap('#play');time.sleep(1.5);ok('sound is flowing through the audio worklet',pg.evaluate('!!node.port&&ac.state==="running"&&T.pk>.02'),pg.evaluate('T.pk.toFixed(3)'))
    # single tap = one step; edits land in the engine
    v=pg.evaluate('S.sq[0].c[1][1]');e=pg.locator('[data-c="1.1"]').first;e.tap();time.sleep(.2);d=json.loads(dump(pg));ok('tapping a step reaches the engine',d['sq'][0]['c'][1][1]==2 and v==0)
    pg.tap('[data-t="Sound"]');pg.tap('[data-kn="I3.lp"]');time.sleep(.2);pg.tap('[data-rep="k.2.1"]');time.sleep(.2);k=pg.evaluate('S.m.I3.k.lp');ok('one tap on + moves one step (chance also opens a range)',abs(k[2]-.02)<1e-6 and k[1]>0,k)
    bx=pg.locator('[data-bar="0"]').bounding_box();pg.touchscreen.tap(bx['x']+4+(bx['width']-8)*.5,bx['y']+15);time.sleep(.2);k=pg.evaluate('S.m.I3.k.lp');d=json.loads(dump(pg));ok('tapping a bar jumps there, engine agrees',abs(k[0]-.5)<.01 and d['m']['I3']['k']['lp']==k,k)
    # press and hold through CDP touch
    cd=c.new_cdp_session(pg);q=pg.locator('[data-rep="k.0.1"]').bounding_box();x,y=q['x']+20,q['y']+18;a0=pg.evaluate('S.m.I3.k.lp[0]');cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});time.sleep(1.2);cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});time.sleep(.2);a1=pg.evaluate('S.m.I3.k.lp[0]');time.sleep(.5);a2=pg.evaluate('S.m.I3.k.lp[0]');ok('press and hold repeats, and stops on release',a1-a0>.05 and a1==a2,f'{a0:.2f}→{a1:.2f}')
    pg.tap('[data-kx]')
    # a swipe that starts on a control must scroll, and must not change anything
    bad=[];n=0
    for tab,sel in [('Beat','[data-c]'),('Beat','[data-rep]'),('Sound','[data-kn]'),('Sound','[data-a]'),('Mix','[data-kn]'),('Patch','#pc'),('Live','[data-a]'),('Beat','#ov')]:
        pg.tap(f'[data-t="{tab}"]');time.sleep(.15)
        if tab=='Mix':pg.evaluate("U.m='TRP';render()");sel='[data-a]'
        els=pg.evaluate('''s=>[...document.querySelectorAll('#main '+s)].map(e=>e.getBoundingClientRect()).filter(r=>r.top>330&&r.bottom<600).map(r=>[r.left+r.width/2,r.top+r.height/2])''',sel)
        if not els:els=pg.evaluate('''s=>[...document.querySelectorAll('#main '+s)].map(e=>e.getBoundingClientRect()).filter(r=>r.bottom<612).slice(-1).map(r=>[r.left+r.width/2,r.top+r.height/2])''',sel)
        for x,y in els[:2]:
            pg.evaluate('scrollTo(0,0)');s0=pg.evaluate('JSON.stringify(S)');n+=1
            cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
            for i in range(1,13):cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-i*14}]});time.sleep(.012)
            cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});time.sleep(.35)
            if pg.evaluate('scrollY')<60 and pg.evaluate('document.documentElement.scrollHeight-innerHeight')>80 or pg.evaluate('JSON.stringify(S)')!=s0:bad.append((tab,sel,pg.evaluate('scrollY')))
    ok('swipes that start on controls scroll the page and change nothing',not bad,f'{n} swipes {bad}')
    # random tapping: no errors, screen and engine stay identical
    random.seed(4);sk={'rsh','rdl','bak','rst','own'}
    for i in range(700):
        r=pg.evaluate('''q=>{const E=$('#sheet').hidden?[...document.querySelectorAll('button')]:[...$('#sheet').querySelectorAll('button')];const L=E.filter(e=>e.offsetWidth&&!['rsh','rdl','bak','rst','own','cap'].includes((e.dataset.a||'').split('.')[0])&&e.id!=='play');const e=L[Math.floor(q*L.length)];e.click();return e.textContent.slice(0,20)}''',random.random())
        if i%7==0:pg.evaluate('''q=>{const c=document.querySelector('canvas');if(!c)return;const r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+q[0]*r.width,clientY:r.top+q[1]*r.height}))}''',[random.random(),random.random()])
        if err:print('after',r,err[0]);break
        if i%100==99:time.sleep(.4)
    time.sleep(1.5);pg.evaluate("$('#sheet').hidden=true");
    if pg.evaluate('recOn'):pg.evaluate('recStop()');time.sleep(.4)
    pg.evaluate('if(queued){}');time.sleep(8);A=json.loads(pg.evaluate('JSON.stringify(S)'));B=json.loads(dump(pg));A.pop('mem',0);B.pop('mem',0)
    df=[k for k in A if A[k]!=B.get(k)];ok('700 random taps: no errors, screen and engine still match',not err and not df,f'errors {len(err)}, differs {df}, faults {pg.evaluate("T.hl")}')
    # memory chip, surprise, undo
    pg.evaluate("$('#sheet').hidden=true;U.sel=null;U.tab='Beat';render()");s0=pg.evaluate('JSON.stringify(S.sq)');pg.tap('#sur');pg.wait_for_function("$('#sur').textContent==='Surprise'",timeout=20000);time.sleep(.3);s1=pg.evaluate('JSON.stringify(S.sq)');pg.tap('#undo');time.sleep(.2);ok('Surprise makes a new beat, Undo brings the old one back',s1!=s0 and pg.evaluate('JSON.stringify(S.sq)')==s0)
    # save → reload → load
    pg.evaluate("post({t:'load',S=PAT.F[5].make()})" if False else "S=PAT.F[5].make();S.dj.p=1;post({t:'load',S});U.tab='Live';U.song=3;U.sv=0;pads.forEach((x,i)=>{if(x){pads[i]=0;post({t:'live',i,on:false})}});render()");time.sleep(2.5);pg.tap('[data-a="sv"]');pg.tap('[data-a="pat.2"]');time.sleep(1.2)
    # recording
    pg.tap('[data-a="rec"]');time.sleep(2.2);pg.tap('[data-a="rec"]');time.sleep(.6);r=pg.evaluate('''async()=>{const b=await recs.blob.arrayBuffer(),d=new DataView(b),n=(b.byteLength-44)/4;let p=0,j=0,l=0;const s=new Int16Array(b,44);for(let i=0;i<s.length;i+=2){p=Math.max(p,Math.abs(s[i]));const q=Math.abs(s[i]-l);j=Math.max(j,q);l=s[i]}const a=await ac.decodeAudioData(b.slice(0));return{sec:n/SR,pk:p/32767,dur:a.duration,ch:a.numberOfChannels}}''');ok('recording is a valid stereo WAV with sound in it',1.8<r['sec']<3 and r['pk']>.05 and r['ch']==2 and abs(r['dur']-r['sec'])<.02,r)
    # own sound
    sr=22050;w=b''.join(struct.pack('<h',int(20000*math.sin(i*.2)*math.exp(-i/4000))) for i in range(sr));open('mine.wav','wb').write(b'RIFF'+struct.pack('<I',36+len(w))+b'WAVEfmt '+struct.pack('<IHHIIHH',16,1,1,sr,sr*2,2,16)+b'data'+struct.pack('<I',len(w))+w)
    pg.set_input_files('#fs','mine.wav');time.sleep(1);ok('your own sound joins the map',pg.evaluate('LIB[LIB.length-1].n==="mine"&&LIB[LIB.length-1].f>300'),pg.evaluate('LIB.length+" sounds, measured "+Math.round(LIB[LIB.length-1].f)+" Hz"'))
    pg.evaluate("S.bpm=133;save()");time.sleep(1);pg.reload();pg.wait_for_function('S&&S.bpm===133',timeout=15000);time.sleep(.5);z=pg.evaluate("[!!pat['3.2'],!!(pat['3.2']&&pat['3.2'].mem),LIB[LIB.length-1].n]");ok('saved beat, its frozen dice, the current beat and your sound all survive a reload',z==[True,True,'mine'],z)
    pg.tap('#play');time.sleep(1);pg.evaluate("U.tab='Live';U.song=0;render()");pg.tap('[data-a="pat.0"]');time.sleep(.2);q1=pg.evaluate('!!queued');pg.wait_for_function('!queued',timeout=15000);ok('a slot tapped while playing waits for the bar, then switches',q1)
    pg.evaluate('U.tab="Live";render()');[pg.tap(f'[data-a="pad.{i}"]') for i in (1,4,6)];time.sleep(.5);pg.screenshot(path='s_live_on.png');[pg.tap(f'[data-a="pad.{i}"]') for i in (1,4,6)];time.sleep(.6);ok('live pads latch and release',pg.evaluate('T.pk>.005&&pads.every(x=>!x)'))
    ok('no page errors in the whole run',not err,err[:3])
    # no-worklet fallback
    c2=b.new_context(viewport={'width':320,'height':568},is_mobile=True,has_touch=True);p2=c2.new_page();e2=[];p2.on('pageerror',lambda e:e2.append(str(e)));p2.add_init_script("Object.defineProperty(BaseAudioContext.prototype,'audioWorklet',{get(){return undefined}})");p2.goto(U);p2.wait_for_function('Object.keys(pat).length>=8');p2.tap('#play');time.sleep(2);ok('still plays where the audio worklet is unavailable',p2.evaluate('!!core&&T.pk>.02') and not e2,e2[:2])
    b.close()
print(P,'passed',F,'failed')
