import asyncio
from playwright.async_api import async_playwright
OUT=[]
def ck(n,ok,note=''): OUT.append(bool(ok)); print(('pass ' if ok else 'FAIL ')+n+('  '+str(note) if note!='' else ''),flush=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking'])
        for w,h in((320,568),(375,667),(390,844),(430,932),(667,375),(844,390),(1024,768)):
            c=await b.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,has_touch=True,is_mobile=True); g=await c.new_page(); err=[]; g.on('pageerror',lambda e:err.append(str(e))); await g.goto('file:///home/claude/app/genesis-live.html#law=21000236'); await g.wait_for_function('S.g&&V.sets[0]&&V.sets[0].n>500',timeout=60000); bad=[]
            for t in('Equations','Controls','Evolve','Map','Measure'):
                await g.tap(f'nav button:has-text("{t}")'); await g.wait_for_timeout(150)
                if t=='Equations': await g.locator('text=Show symbols').tap()
                r=await g.evaluate("""()=>{const o=[],P=$('#page').getBoundingClientRect();if($('#page').scrollWidth>$('#page').clientWidth+1)o.push('page scrolls sideways');for(const e of document.querySelectorAll('#page section.on *, nav *, #stage .b')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.right>innerWidth+1||r.left<-1)o.push((e.className||e.tagName)+' '+Math.round(r.left)+'..'+Math.round(r.right));if((e.tagName==='BUTTON'||e.getAttribute('role')==='button')&&(r.height<43.5||r.width<43.5))o.push('small '+(e.textContent||'').slice(0,18)+' '+Math.round(r.width)+'x'+Math.round(r.height));if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1)o.push('clipped '+e.textContent);}return o.slice(0,6)}""")
                bad+=[t+': '+x for x in r]
            hh=await g.evaluate("[$('#cv').clientWidth,$('#cv').clientHeight]"); ck(f'layout {w}x{h}',not bad and not err and min(hh)>140,bad[:5] or hh); await c.close()
        # scrolling that starts on a control must scroll and must not trigger it
        c=await b.new_context(viewport=dict(width=375,height=667),device_scale_factor=1,has_touch=True,is_mobile=True); g=await c.new_page(); await g.goto('file:///home/claude/app/genesis-live.html#law=21000046'); await g.wait_for_function('S.g&&V.sets[0]&&V.sets[0].n>500',timeout=60000); cd=await c.new_cdp_session(g)
        async def swipe(x,y,dy):
            await cd.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
            for i in range(1,13): await cd.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=x,y=y+dy*i/12)])); await g.wait_for_timeout(16)
            await cd.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        ST="JSON.stringify([S.g,[...S.off],S.ms,S.start,S.starts,S.show,S.at,S.trail,S.rate])"
        for t,sel in(('Equations','#s-eq [data-id="T0"]'),('Controls','button[aria-label="Turning more"]'),('Controls','text=Largest strand'),('Evolve','.kid'),('Map','#map'),('Measure','#pb')):
            await g.tap(f'nav button:has-text("{t}")')
            if t=='Evolve': await g.locator('text=Make 6 mutants').tap(); await g.wait_for_function('kids.length===6&&kids.every(k=>k.done)',timeout=120000)
            q=g.locator(sel).first; await q.scroll_into_view_if_needed(); await g.wait_for_timeout(200); r=await q.bounding_box(); y=min(600,max(300,r['y']+r['height']/2)); a=await g.evaluate(ST); s0=await g.evaluate("$('#page').scrollTop"); await swipe(r['x']+r['width']/2,y,-120); await g.wait_for_timeout(250); s1=await g.evaluate("$('#page').scrollTop"); await swipe(187,480,90); await g.wait_for_timeout(200); s2=await g.evaluate("$('#page').scrollTop"); ck(f'scrolling from {sel} in {t}',(s1!=s0 or s2!=s1) and a==await g.evaluate(ST),(s0,s1,s2))
        # finger on the picture turns it, two fingers zoom, page stays
        q0=await g.evaluate('V.q'); s0=await g.evaluate("$('#page').scrollTop"); await g.evaluate('S.turn=false'); await swipe(180,140,-80); q1=await g.evaluate('V.q'); await cd.send('Input.synthesizePinchGesture',dict(x=180,y=130,scaleFactor=1.6,gestureSourceType='touch')); z=await g.evaluate('V.zoom'); ck('finger turns, pinch zooms',sum(abs(a-b) for a,b in zip(q0,q1))>.05 and z>1.15 and s0==await g.evaluate("$('#page').scrollTop"),round(z,2))
        print(sum(OUT),'of',len(OUT)); await b.close()
asyncio.run(main())
