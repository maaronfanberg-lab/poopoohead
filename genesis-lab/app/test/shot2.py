import sys,asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-networking']); c=await b.new_context(viewport=dict(width=375,height=667),device_scale_factor=2,has_touch=True,is_mobile=True); g=await c.new_page(); log=[]
        g.on('pageerror',lambda e:log.append('ERROR '+str(e))); await g.goto('file:///home/claude/app/genesis-live.html'); await g.wait_for_timeout(9000); await g.screenshot(path='/tmp/tt/a1.png')
        await g.evaluate("$('#page').scrollTop=430"); await g.wait_for_timeout(900); await g.screenshot(path='/tmp/tt/a2.png')
        await g.tap('nav button:has-text("Evolve")'); await g.tap('text=Make 6 mutants'); await g.wait_for_timeout(30000); await g.screenshot(path='/tmp/tt/a3.png')
        await g.tap('nav button:has-text("Map")'); await g.wait_for_timeout(1500); await g.screenshot(path='/tmp/tt/a4.png')
        await g.tap('nav button:has-text("Measure")'); await g.wait_for_timeout(14000); await g.evaluate("$('#page').scrollTop=330"); await g.wait_for_timeout(1500); await g.screenshot(path='/tmp/tt/a5.png')
        print(await g.evaluate("[S.name,S.loc,(()=>{const i=MAP.seed.indexOf(S.g.seed);let d=0;for(let k=0;k<37;k++)d+=(MAP.Z[i*37+k]/31-S.z[k])**2;return Math.sqrt(d)})()]")); print(log); await b.close()
asyncio.run(main())
