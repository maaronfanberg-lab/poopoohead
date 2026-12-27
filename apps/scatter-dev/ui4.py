import time,struct,math
from playwright.sync_api import sync_playwright
P=F=0
def ok(n,c,d=''):
    global P,F
    if c:P+=1
    else:F+=1
    print(('pass ' if c else 'FAIL ')+n+(f'  [{d}]' if d!='' else ''))
# a known "voice": 0.25 s of 700 Hz every second, quiet, with room noise
sr=48000;import random
random.seed(1);w=[int(32767*(.06*math.sin(2*math.pi*700*i/sr)*max(0,1-(i%sr)/12000)+.0002*random.uniform(-1,1))) for i in range(sr*4)]
open('voice.wav','wb').write(b'RIFF'+struct.pack('<I',36+len(w)*2)+b'WAVEfmt '+struct.pack('<IHHIIHH',16,1,1,sr,sr*2,2,16)+b'data'+struct.pack('<I',len(w)*2)+struct.pack(f'<{len(w)}h',*w))
CH='/usr/bin/google-chrome';U='http://localhost:8791/scatter.html'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture=/home/claude/scatter2/voice.wav'])
    c=b.new_context(viewport={'width':375,'height':667},device_scale_factor=2,is_mobile=True,has_touch=True);pg=c.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)))
    pg.add_init_script("window.__as=[];Object.defineProperty(navigator,'audioSession',{value:{set type(v){__as.push(v)},get type(){return __as[__as.length-1]}}});const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.__gum=[];navigator.mediaDevices.getUserMedia=c=>{__gum.push([c.audio.echoCancellation,__as[__as.length-1]]);return g(c)}")
    pg.goto(U);pg.wait_for_function('Object.keys(pat).length>=8');time.sleep(.4)
    pg.tap('[data-t="Live"]');pg.tap('[data-a="gom"]');pg.tap('[data-a="mic"]');time.sleep(3.2)
    ok('mic opens raw, after the session allows recording',pg.evaluate('JSON.stringify(__gum)')=='[[false,"play-and-record"]]',pg.evaluate('JSON.stringify(__gum)'))
    ok('live mic is heard with the beat stopped, and its hits are counted',pg.evaluate('T.mh')>=2 and pg.evaluate('Math.max(T.pk,T.bl[3],T.bl[0])')>=0,f"hits {pg.evaluate('T.mh')}, level {pg.evaluate('T.mc'):.3f}")
    m=0
    for i in range(30):m=max(m,pg.evaluate('T.pk'));time.sleep(.05)
    ok('sound reaches the output',m>.01,f'{m:.3f}');pg.screenshot(path='s_mic.png')
    pg.tap('[data-a="msp.1"]');time.sleep(.8);ok('"Phone speaker" switches to echo cancelling',pg.evaluate('__gum[__gum.length-1][0]')==True and pg.evaluate('S.m.MIC.on')==1);pg.tap('[data-a="msp.0"]');time.sleep(.6)
    pg.tap('#play');time.sleep(1);pg.tap('#sur');pg.wait_for_function("$('#sur').textContent==='Surprise'");time.sleep(.5);ok('Surprise keeps the mic on',pg.evaluate('S.m.MIC.on===1&&!!mst'))
    pg.evaluate("$('[data-a=\"mic\"]').scrollIntoView({block:'center'})");pg.tap('[data-a="mic"]');time.sleep(.4);ok('turning it off closes the mic and restores playback',pg.evaluate('!mst&&__as[__as.length-1]')=='playback')
    # record into an instrument
    pg.tap('[data-t="Sound"]');pg.evaluate("scrollTo(0,0)");pg.tap('[data-a="snd"]');time.sleep(.3);n0=pg.evaluate('LIB.length');pg.evaluate("$('[data-a=\"cap\"]').scrollIntoView({block:'center'})");pg.tap('[data-a="cap"]');time.sleep(1.0)
    q=max(pg.evaluate('T.pk') for _ in range(3));L=pg.evaluate("$('[data-a=\"cap\"]').textContent");time.sleep(.5);pg.screenshot(path='s_cap.png');pg.tap('[data-a="cap"]');time.sleep(.9)
    r=pg.evaluate('''()=>{const h=LIB[LIB.length-1];let p=0,z=0;for(let i=1;i<h.d.length;i++){p=Math.max(p,Math.abs(h.d[i]));}let j=0;for(let i=0;i<h.d.length-6000;i++)if(Math.abs(h.d[i])>Math.abs(h.d[j]))j=i;const N=j+4800;let f=-1,l=0;let gap=0;for(let i=j;i<N;i++){const e=Math.abs(h.d[i+1]-2*Math.cos(2*Math.PI*700/SR)*h.d[i]+h.d[i-1]);if(e>gap)gap=e}for(let i=j;i<N;i++)if(h.d[i-1]<0&&h.d[i]>=0){if(f<0)f=i;l=i;z++}return{gap,n:h.n,sec:h.d.length/SR,pk:p,hz:(z-1)/(l-f)*SR,sel:S.m['I'+U.i].smp===LIB.length-1}}''')
    ok('recorded sound: right pitch, levelled, assigned to the instrument',pg.evaluate('LIB.length')==n0+1 and abs(r['hz']-700)<6 and abs(r['pk']-.9)<.01 and r['sel'] and r['gap']<.05,r)
    ok('silence trimmed off a 1.5 s take',r['sec']<1.45,f"{r['sec']:.2f} s")
    ok('mic closes itself after recording',pg.evaluate('!mst&&__as[__as.length-1]')=='playback')
    pg.evaluate("save()");time.sleep(.9);pg.reload();pg.wait_for_function('Object.keys(pat).length>=8&&LIB.length>84',timeout=15000);time.sleep(.5);ok('recording survives a reload, mic starts off',pg.evaluate('LIB[LIB.length-1].n==="Mic 1"&&S.m.MIC.on===0'))
    # blocked mic
    c2=b.new_context(viewport={'width':375,'height':667},is_mobile=True,has_touch=True);p2=c2.new_page();p2.on('pageerror',lambda e:err.append(str(e)));p2.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('x','NotAllowedError'))");p2.goto(U);p2.wait_for_function('Object.keys(pat).length>=8');p2.tap('[data-t="Live"]');p2.tap('[data-a="mic"]');time.sleep(1.2);ok('a blocked mic says what to do and stays off',p2.evaluate("!$('#say').hidden&&/Allow the microphone/.test($('#say').textContent)&&S.m.MIC.on===0"))
    # fallback path with mic
    c3=b.new_context(viewport={'width':375,'height':667},is_mobile=True,has_touch=True);p3=c3.new_page();p3.on('pageerror',lambda e:err.append(str(e)));p3.add_init_script("Object.defineProperty(BaseAudioContext.prototype,'audioWorklet',{get(){return undefined}})");p3.goto(U);p3.wait_for_function('Object.keys(pat).length>=8');p3.tap('[data-t="Live"]');p3.tap('[data-a="mic"]');time.sleep(3);ok('mic also works without the audio worklet',p3.evaluate('T.mh>=1'),p3.evaluate('T.mh'))
    ok('no page errors',not err,err[:3]);b.close()
print(P,'passed',F,'failed')
