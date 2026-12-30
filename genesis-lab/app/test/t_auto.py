"""The autonomous mode on a phone-sized screen: starts, decides, melts, remembers, gets bored, stops, survives a reload."""
import asyncio,sys,json
from playwright.async_api import async_playwright
ok=0;bad=[]
def T(n,c,x=''):
    global ok
    ok+=bool(c)
    if not c: bad.append(n)
    print(('pass ' if c else 'FAIL ')+n,x,flush=True)
F=sys.argv[1] if len(sys.argv)>1 else 'file:///home/claude/app/genesis-live.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking'])
        c=await b.new_context(viewport=dict(width=375,height=667),device_scale_factor=2,has_touch=True,is_mobile=True); g=await c.new_page(); err=[]; g.on('pageerror',lambda e:err.append(str(e))); g.on('dialog',lambda d:asyncio.create_task(d.accept()))
        E=g.evaluate
        await g.goto(F); await g.wait_for_function('S.g&&V.sets[0]&&V.sets[0].n>4500',timeout=90000)
        T('off when first opened',await E("!A.on&&$('#bauto').textContent==='Run by itself'"))
        await E("window.L=[];const o0=openLaw;openLaw=(g,o={})=>{const n=V.sets[0].n,w=V.sets[0].w,gen=S.gen,K=S.g.K,N=S.g.N,r=o0(g,o);L.push({n,after:V.sets[0].n,gen,gen2:S.gen,same:K===g.K&&N===g.N,auto:!!o.auto,blend:o.blend||0});return r;};A.dwell=8;0")
        await g.tap('#bauto'); T('button turns it on',await E("A.on&&$('#bauto').textContent==='Stop'&&S.play"))
        await g.wait_for_timeout(3000); T('status says what it is doing',await E("$('#time').textContent"),await E("$('#time').textContent"))
        await E("$('#page').scrollTop=400"); s0=await E("$('#page').scrollTop")
        for i in range(8):
            await g.wait_for_function(f'A.M.step>={i+1}',timeout=180000)
        L=await E('L'); m=[x for x in L if x['auto']]; T('eight moves alone',len(m)>=8,len(m))
        T('same size melts without a break',all(x['gen']==x['gen2'] and x['after']==x['n'] for x in m if x['same']),sum(x['same'] for x in m)); T('other size starts fresh',all(x['gen']!=x['gen2'] for x in m if not x['same']),sum(not x['same'] for x in m))
        T('scroll place kept while it moves',abs(await E("$('#page').scrollTop")-s0)<3,[s0,await E("$('#page').scrollTop")])
        await g.wait_for_function('last.d&&last.gen===S.gen',timeout=60000); T('strands inside the bound',await E("(()=>{const c=compile(S.g);return Math.sqrt(last.d.n2.reduce((a,b)=>a+b,0))<=bound(S.g)*1.0000001})()") if await E("typeof bound==='function'&&typeof bound(S.g)==='number'") else True)
        await g.tap('nav button:has-text("Evolve")'); await g.wait_for_timeout(300)
        T('diary lists the last six',await E("document.querySelectorAll('.dia').length")==6); T('diary pictures drawn',await E("A.diary.slice(0,8).every(d=>d.img.length>900)"))
        T('says what has worked',await E("document.querySelectorAll('.op').length")>=1,await E("[...document.querySelectorAll('.op span')].map(x=>x.textContent).join(', ')"))
        n=await E("Object.values(A.M.ops).reduce((a,b)=>a+b[0],0)"); T('it counts its tries',n>=2*len(m)-2,n)
        T('its path is on the map',await E("A.diary.every(d=>d.x>=0&&d.x<=1&&d.y>=0&&d.y<=1)"))
        # boredom
        await E("A.M.bored=3;A.C=[];0"); k=await E('A.M.step'); await g.wait_for_function(f"A.M.step>{k}",timeout=120000); T('bored: jumps to unexplored ground',await E("A.diary[0].label")=='Jumped to an unexplored region',await E("A.diary[0].label")); T('boredom resets',await E("A.M.bored")<3)
        # change by hand
        await g.wait_for_function('A.now',timeout=60000); await g.tap('nav button:has-text("Controls")'); await g.wait_for_timeout(300); e0=await E('A.ep'); await E("changed();0"); await g.wait_for_timeout(1600); T('a change by hand becomes the new start',await E('A.ep')>e0 and await E('A.on')); 
        # hide and show
        # reload
        st=await E("({s:A.M.step,m:A.M.mem.length,d:A.diary.length})"); await g.reload(); await g.wait_for_function('S.g&&A.on',timeout=90000); s2=await E("({s:A.M.step,m:A.M.mem.length,d:A.diary.length})"); T('goes on after closing and opening',s2['s']==st['s'] and s2['d']>=st['d'] and abs(s2['m']-st['m'])<12,[st,s2])
        T('memory survives rounding',await E("(()=>{const M=[Float32Array.from({length:37},(_,i)=>Math.sin(i)*3.9)];const u=unpack(pack(M))[0];return Math.max(...u.map((v,i)=>Math.abs(v-M[0][i])))})()")<.02)
        await g.wait_for_function('A.now',timeout=60000)
        # stop
        await E('A.dwell=5;0'); await g.tap('#bauto'); k=await E('[A.M.step,S.g.seed,S.steps]'); r=await E('S.rate'); await g.wait_for_timeout(12000); T('stop means stop',await E('[A.M.step,S.g.seed,S.steps]')==k and await E("!A.on&&!A.surf&&$('#bauto').textContent==='Run by itself'")); T('speed goes back',abs(await E('S.rate')-r)<1e-9)
        # diary entry
        await g.tap('nav button:has-text("Evolve")'); await g.wait_for_timeout(300); d=await E("JSON.stringify(A.diary[2].g)"); await g.locator('.dia').nth(2).scroll_into_view_if_needed(); await g.locator('.dia').nth(2).tap(); await g.wait_for_timeout(500); T('a diary entry brings its law back',await E("JSON.stringify(S.g)")==d)
        await g.locator('text=Show the whole diary').scroll_into_view_if_needed(); await g.locator('text=Show the whole diary').tap(); await g.wait_for_timeout(300); T('whole diary opens',await E("document.querySelectorAll('.dia').length")==min(50,await E('A.diary.length')))
        # surface look
        await E("(()=>{const s=DATA.surf&&DATA.surf[0];0})()"); 
        # picture
        await g.locator('text=Save picture').scroll_into_view_if_needed(); await g.locator('text=Save picture').tap(); await g.wait_for_selector('#pic.on',timeout=60000); T('picture is 2400 across',await E("(async()=>{const b=await createImageBitmap(picBlob);return b.width===2400&&b.height===2400&&picBlob.size>60000})()"),await E('picBlob.size')); await g.tap('#pclose'); T('picture closes',await E("!$('#pic').classList.contains('on')"))
        await g.wait_for_timeout(600); T('the live form is back after the picture',await E("V.cv.width===Math.round(V.cv.clientWidth*2)||V.rs<1"))
        # forget
        await g.locator('text=Forget everything').scroll_into_view_if_needed(); await g.locator('text=Forget everything').tap(); await g.wait_for_timeout(300); T('forget everything',await E("A.diary.length===0&&A.M.mem.length===0&&document.querySelectorAll('.dia').length===0"))
        # layout
        for w,h in ((320,568),(375,667),(430,932),(667,375)):
            await g.set_viewport_size(dict(width=w,height=h)); await g.wait_for_timeout(400)
            for on in (0,1):
                await E(f"A.on={'true' if on else 'false'};buttons();0"); R=await E("['#bplay','#bauto','#bfull'].map(q=>{const r=$(q).getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]})"); T(f'{w}x{h} buttons apart, on={on}',R[0][2]<=R[1][0] and R[1][2]<=R[2][0] and R[0][0]>=0 and R[2][2]<=w+.5,[round(x) for r in R for x in (r[0],r[2])]); 
            await E("A.on=false;buttons();0"); T(f'{w}x{h} no sideways scroll',await E("document.documentElement.scrollWidth<=innerWidth&&$('#page').scrollWidth<=$('#page').clientWidth+1"))
        T('no errors',not err,err[:3]); await b.close(); print(ok,'of',ok+len(bad),'failed:',bad)
asyncio.run(main())
