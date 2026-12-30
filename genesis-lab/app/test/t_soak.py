"""Leaves the autonomous mode running with short stays and watches memory, stored data and errors."""
import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking','--js-flags=--expose-gc','--enable-precise-memory-info']); c=await b.new_context(viewport=dict(width=375,height=667),device_scale_factor=1,has_touch=True,is_mobile=True); g=await c.new_page(); err=[]; g.on('pageerror',lambda e:err.append(str(e)))
        await g.goto('file:///home/claude/app/genesis-live.html'); await g.wait_for_function('S.g&&V.sets[0]',timeout=90000); await g.evaluate("A.dwell=3;0"); await g.tap('#bauto'); s=0
        for i in range(int(sys.argv[1])):
            await g.wait_for_timeout(30000); await g.evaluate('window.gc&&gc()'); r=await g.evaluate("[A.M.step,A.on,A.M.mem.length,A.diary.length,A.diary.filter(d=>/^Jumped/.test(d.label)).length,Math.round(performance.memory.usedJSHeapSize/1e6),Math.round(Object.keys(localStorage).reduce((a,k)=>a+localStorage[k].length,0)/1e3),last.gen===S.gen,Math.max(...V.sets.map(s=>s.n)),jobs.size]"); print(r,flush=True); assert r[0]>s or i<1,'stuck'; s=r[0]
        print('errors',err); await b.close()
asyncio.run(main())
