import sys,asyncio,json,math
from playwright.async_api import async_playwright
OUT=[]
def ck(n,ok,note=''): OUT.append((n,bool(ok),note)); print(('pass ' if ok else 'FAIL ')+n+('  '+str(note) if note!='' else ''),flush=True)
ECHO="()=>new Promise(r=>{const id=++jid;jobs.set('e'+id,m=>r({mask:m.mask,ms:m.ms,g:m.g,n:m.n,rate:m.rate,play:m.play,L:m.L}));LW.postMessage({t:'echo',id})})"
Z="()=>new Promise(r=>{const g=S.gen,k=JSON.stringify([S.gen,[...S.off],S.ms]);job(eff(),{ms:S.ms,keep:true},a=>r(a.alive?Array.from(zscore(a.f)):null))})"
d=lambda a,b:math.sqrt(sum((x-y)**2 for x,y in zip(a,b))) if a and b else 99
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking']); c=await b.new_context(viewport=dict(width=375,height=667),device_scale_factor=1,has_touch=True,is_mobile=True,permissions=['clipboard-read','clipboard-write']); g=await c.new_page(); err=[]
        g.on('pageerror',lambda e:err.append(str(e))); await g.goto('file:///home/claude/app/genesis-live.html#law=21000046'); await g.wait_for_function('S.g&&V.sets[0]&&V.sets[0].n>3000',timeout=60000)
        ev=g.evaluate; tab=lambda t:g.tap(f'nav button:has-text("{t}")'); echo=lambda:ev(ECHO); z=lambda:ev(Z)
        async def tap(t,root='#page section.on'): 
            q=g.locator(f'{root} button.k',has_text=t).first; await q.scroll_into_view_if_needed(); await q.tap(); await g.wait_for_timeout(120)
        # numbers of the panel against the engine
        for t,i in(('Equations','eq'),('Controls','ctl'),('Evolve','evo'),('Map','map'),('Measure','mea')):
            await tab(t); ck('tab '+t,await ev(f"$('#s-{i}').classList.contains('on')&&document.querySelectorAll('#page>section.on').length===1"))
        z0=await z(); base=(await echo())['g']
        if len(sys.argv)<2:
            await tab('Equations'); z0=await z(); n=await ev('Tflat.length'); ids=await ev("[...new Set(Tflat.filter(t=>!t.lock).map(t=>t.id))]"); bad=[];weak=[]
            base=(await echo())['g']
            for k in ids:
                q=g.locator(f'#s-eq [data-id="{k}"]').first; await q.scroll_into_view_if_needed(); await q.tap(position=dict(x=20,y=20)); await g.wait_for_timeout(60); e=await echo(); want=await ev(f"JSON.stringify(without(S.g,new Set(['{k}'])))"); 
                if e['g']!=want or e['g']==base: bad.append(k)
                if len(weak)<99 and ids.index(k)%4==0: weak.append((k,round(d(z0,await z()),2)))
                q=g.locator(f'#s-eq [data-id="{k}"]').first; await q.scroll_into_view_if_needed(); await q.tap(position=dict(x=20,y=20)); await g.wait_for_timeout(60)
                if (await echo())['g']!=base: bad.append(k+' back')
            ck(f'every term switches off and on ({len(ids)} terms, {n} places)',not bad,bad); ck('switching terms changes the form',sum(w>.05 for _,w in weak)>=.6*len(weak),weak)
            await g.locator('#s-eq [data-id="M0"]').first.tap(position=dict(x=20,y=20)); await g.locator('#s-eq [data-id="G0"]').first.tap(position=dict(x=20,y=20)); ck('saturation cannot be switched off',await ev("S.off.size===1&&S.off.has('M0')")); await ev("$('#page').scrollTop=0"); await tap('Turn all terms on'); ck('all terms on again',(await echo())['g']==base)
            await tap('Show symbols'); a=await ev("[$('.sy').style.display,$('.sy').children.length]"); await tap('Hide symbols'); ck('symbols list',a[0]=='' and a[1]>10 and await ev("$('.sy').style.display==='none'"),a[1]//2)
            s1=await ev("Tflat.map(t=>+t.el.style.getPropertyValue('--s'))"); await g.wait_for_timeout(2500); s2=await ev("Tflat.map(t=>+t.el.style.getPropertyValue('--s'))"); ck('term meters move with the law',sum(abs(x-y)>.01 for x,y in zip(s1,s2))>5,sum(abs(x-y)>.01 for x,y in zip(s1,s2)))
            await tab('Controls')
            for t,w in(('Three largest',3),('Largest strand',1),('One mixed strand',1),('All strands',6)): await tap(t); await g.wait_for_timeout(500); v=await ev('visible()'); ck('show '+t,len(v)==w and (t!='One mixed strand' or v==[6]),v)
            gn=['Pump','Breathing','Turning','Fractional diffusion','Coupling between strands','Drive','Triads','Scale twist','Competition','Dephasing','Memory time','Noise']; ix=[3,11,0,4,1,6,2,10,9,5,7,8]
            for nme,i in zip(gn,ix):
                m=g.locator(f'button[aria-label="{nme} more"]'); l=g.locator(f'button[aria-label="{nme} less"]'); await m.scroll_into_view_if_needed()
                for _ in range(5): await m.tap()
                e=await echo(); up=e['ms'][i]; oth=all(abs(x-1)<1e-9 for j,x in enumerate(e['ms']) if j!=i); zz=d(z0,await z())
                for _ in range(10): await l.tap()
                lo=(await echo())['ms'][i]
                for _ in range(4): await m.tap()
                bk=(await echo())['ms'][i]; ck('strength '+nme,abs(up-3)<1e-6 and abs(lo-1/3)<1e-6 and abs(bk-1)<1e-9 and oth and zz>.05,f'form moved {zz:.2f}')
        await tab('Controls')
        if len(sys.argv)<2 or sys.argv[1]!='part3':
            await g.locator('button[aria-label="Pump more"]').tap(); await tap('Reset strengths'); ck('reset strengths',all(x==1 for x in (await echo())['ms']))
            D='Array.from(V.sets[0].d.slice(0,900))'; s0=await ev('S.start'); await g.wait_for_timeout(3000); x0=await ev(D); await tap('New start'); await g.wait_for_timeout(3000); s1=await ev('S.start'); x1=await ev(D); ck('new start',s0!=s1 and d(x0,x1)>.1,round(d(x0,x1),2)); await tap('Start from the paper'); ck('start from the paper',await ev('S.start===S.g.seed*1000'))
            m=g.locator('button[aria-label="Starts at once more"]'); await m.scroll_into_view_if_needed(); L=[]
            for _ in range(3): await m.tap(); await g.wait_for_timeout(300); L.append(((await echo())['n'],await ev('V.sets.length')))
            await g.wait_for_timeout(2500); far=await ev("(()=>{const a=V.sets[0].d,b=V.sets[1].d;let s=0;for(let i=0;i<900;i++)s+=Math.abs(a[i]-b[i]);return s/900})()"); ck('starts at once',L==[(2,2),(4,4),(8,8)] and far>1e-3,(L,round(far,3)))
            for _ in range(3): await g.locator('button[aria-label="Starts at once less"]').tap(); await g.wait_for_timeout(200)
            q=await ev('S.g.sig[0]'); nm='Strand 1, positive eigenvalues'; await g.locator(f'button[aria-label="{nm} {"less" if q>1 else "more"}"]').tap(); await g.wait_for_timeout(300); e=json.loads((await echo())['g']); ck('positive eigenvalues',e['sig'][0]!=q,(q,e['sig'][0]))
            await g.locator('button[aria-label="Matrix size more"]').tap(); await g.wait_for_timeout(500); e=json.loads((await echo())['g']); ck('matrix size',e['N']==4 and len(e['sig'])==e['K']); await g.locator('button[aria-label="Matrix size less"]').tap(); await g.wait_for_timeout(500); ck('matrix size back',json.loads((await echo())['g'])['N']==3)
            await g.locator('button[aria-label="Speed more"]').tap(); a=(await echo())['rate']; await g.locator('button[aria-label="Speed less"]').tap(); ck('speed',a==16 and (await echo())['rate']==8)
            await g.locator('button[aria-label="Trail length less"]').tap(); await g.wait_for_timeout(200); a=((await echo())['L'],await ev('V.len')); await g.locator('button[aria-label="Trail length more"]').tap(); await g.wait_for_timeout(200); ck('trail length',a==(4800,4800) and await ev('V.len')==9600,a)
            a=await ev('V.zoom'); await g.locator('button[aria-label="Zoom more"]').tap(); b1=await ev('V.zoom'); await g.locator('button[aria-label="Zoom less"]').tap(); ck('zoom',b1>a and abs(await ev('V.zoom')-a)<1e-9)
            await tap('Turn by itself'); q0=await ev('V.q'); await g.wait_for_timeout(400); q1=await ev('V.q'); await g.locator('button[aria-label="Turn sideways more"]').tap(); q2=await ev('V.q'); await g.locator('button[aria-label="Tilt more"]').tap(); q3=await ev('V.q'); ck('turning by itself stops',d(q0,q1)<1e-9); ck('turn and tilt buttons',d(q1,q2)>.1 and d(q2,q3)>.1); await tap('Turn by itself'); await g.wait_for_timeout(400); ck('turns by itself again',d(q3,await ev('V.q'))>1e-4)
            PX="()=>{V.lines(visible(),S.color==='paper'?range(S.g.K+1).map(()=>WHITE):[...COL.slice(0,S.g.K),MIXC],{speed:S.color==='speed'});const g=V.gl,b=new Uint8Array(V.w*V.h*4);g.readPixels(0,0,V.w,V.h,g.RGBA,g.UNSIGNED_BYTE,b);let s=0,c=0,l=0;for(let i=0;i<b.length;i+=4){const m=Math.max(b[i],b[i+1],b[i+2]),n=Math.min(b[i],b[i+1],b[i+2]);if(m>20){l++;c+=m-n;}}return[l,c/Math.max(1,l)]}"
            await g.wait_for_timeout(1500); P={}
            for t in('By strand and speed','White, as in the paper','By strand'): await tap(t); await g.wait_for_timeout(200); P[t]=await ev(PX)
            ck('colour choices',P['White, as in the paper'][1]<2 and P['By strand'][1]>40 and P['By strand and speed'][1]<P['By strand'][1]-1 and P['By strand'][0]>2000,{k:[v[0],round(v[1],1)] for k,v in P.items()})
        # evolve
        await tab('Evolve'); a=await ev('JSON.stringify(S.g)'); await tap('Make 6 mutants'); await g.wait_for_function('kids.length===6&&kids.every(k=>k.done)',timeout=90000); k=await ev("kids.map(k=>[k.kind,k.alive,k.note,JSON.stringify(k.g)!==JSON.stringify(S.g)])"); ck('six mutants',len({x[0] for x in k})>=5 and all(x[3] for x in k),[x[0] for x in k])
        i=[x[1] for x in k].index(True); want=await ev(f'JSON.stringify(kids[{i}].g)'); await g.locator('.kid').nth(i).tap(); await g.wait_for_timeout(300); ck('growing a mutant',(await echo())['g']==want and await ev('S.at===1&&S.steps===1')); await tap('Back one step'); ck('back one step',(await echo())['g']==a); await tap('Forward one step'); ck('forward one step',(await echo())['g']==want)
        await tap('Save this law'); await tap('Back one step'); await g.wait_for_timeout(200); await g.locator('#saved .row button').first.tap(); await g.wait_for_timeout(300); ck('saved law opens',(await echo())['g']==want); 
        await tap('Copy link'); u=await ev('navigator.clipboard.readText()'); pg=await c.new_page(); await pg.goto(u); await pg.wait_for_function('S.g',timeout=30000); ck('link reopens the same law',await pg.evaluate('JSON.stringify(S.g)')==want,f'{len(u)} characters'); await pg.close()
        await g.locator('#saved button',has_text='Delete').tap(); ck('delete saved',await ev("!$('#saved .row')"))
        await tap('Cross with 6 laws'); await g.wait_for_function('kids.length===6&&kids.every(k=>k.done)',timeout=90000); ck('six crossings',await ev("kids.every(k=>k.kind==='cross')")); await tap('Search for rare forms'); await g.wait_for_function('search&&search.n>=24',timeout=180000); r=await ev("[search.n,search.best.map(k=>+k.loc.nov.toFixed(2)),search.best.map(k=>k.loc.pct)]"); ck('search for rare forms',r[1]==sorted(r[1],reverse=True) and len(r[1])==6 and min(r[2])>50,r); await g.locator('.kid').first.tap(); await g.wait_for_timeout(300); ck('opening a found law stops the search',await ev('search===null'))
        # map
        await tab('Map'); await g.wait_for_timeout(300); a=await ev('S.g.seed'); bx=await g.locator('#map').bounding_box(); await g.touchscreen.tap(bx['x']+bx['width']*.4,bx['y']+bx['height']*.45); await g.wait_for_timeout(400); s=await ev('S.g.seed'); mx=await ev("(()=>{const i=MAP.seed.indexOf(S.g.seed);return [MAP.x[i],MAP.y[i]]})()"); ck('tap on the map opens the law under the finger',s!=a and abs(mx[0]-((.4-.5)/.96+.5))<.02 and abs(mx[1]-((.45-.5)/.96+.5))<.02,s)
        await tap('Closer'); a=await ev('MV.z'); await tap('Wider'); ck('map closer and wider',a>1.5 and await ev('MV.z')==1); 
        for t in('Random law','Law outside the study'): a=await ev('S.g.seed'); await tap(t); await g.wait_for_timeout(200); ck(t,await ev('S.g.seed')!=a)
        for t,k in(('Regularity','regular'),('Surfaces','surface'),('Number of strands','strands')): await tap(t); ck('map by '+t,await ev('MV.by')==k)
        if await ev("Array.from(MAP.surf).some(x=>x>2)"): await tap('Law with a surface'); await g.wait_for_timeout(1500); await g.wait_for_function('surfSeen>0',timeout=40000); ck('law with a surface',await ev("S.show==='surface'&&S.g.K>=3&&surfSeen>0"))
        # measure
        await ev("S.show='all'"); await ev("openSeed(21000046)"); await tab('Measure'); await g.wait_for_timeout(16000); r=await ev("[$('#bt').textContent,$('#lt').textContent,$('#ls').textContent,$('#rt').textContent,$('#rs').textContent,parseFloat($('#bi').style.width)]"); ck('measurements',0<r[5]<100 and 'measuring' not in r[1] and 'Rarer' in r[3],r)
        nn=await ev("['#pe','#pb','#pn'].map(q=>{const c=$(q),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>0;return n})"); ck('plots drawn',min(nn)>300,nn)
        await g.tap('#bplay'); a=await ev('V.sets[0].w'); await g.wait_for_timeout(700); ck('pause',(await echo())['play']==False and a==await ev('V.sets[0].w')); await g.tap('#bplay'); await g.wait_for_timeout(700); ck('play',a!=await ev('V.sets[0].w'))
        h0=await ev("$('#cv').clientHeight"); await g.tap('#bfull'); await g.wait_for_timeout(200); h1=await ev("$('#cv').clientHeight"); await g.tap('#bfull'); ck('full screen and back',h1>650 and await ev("$('#cv').clientHeight")==h0,(h0,h1))
        # combinations: term off + strength + new size + mutant, engine still matches the panel
        await tab('Equations'); await g.locator('#s-eq [data-id="N1"]').first.scroll_into_view_if_needed(); await g.locator('#s-eq [data-id="N1"]').first.tap(position=dict(x=20,y=20)); await tab('Controls'); await g.locator('button[aria-label="Drive more"]').tap(); await g.locator('button[aria-label="Matrix size more"]').scroll_into_view_if_needed(); await g.locator('button[aria-label="Matrix size more"]').tap(); await g.wait_for_timeout(500); e=await echo(); h=json.loads(e['g']); ck('combination of term, strength and size',h['N']==4 and h['cells'][1]['nu']==0 and e['ms'][6]>1.3 and e['g']==await ev('JSON.stringify(eff())'))
        ck('no script errors',not err,err[:3]); print(sum(o[1] for o in OUT),'of',len(OUT),'pass'); await b.close()
asyncio.run(main())
