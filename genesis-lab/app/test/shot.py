import sys,asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); c=await b.new_context(viewport=dict(width=375,height=667),device_scale_factor=2,has_touch=True,is_mobile=True); g=await c.new_page(); log=[]
        g.on('console',lambda m:log.append(m.text)); g.on('pageerror',lambda e:log.append('ERROR '+str(e))); await g.goto('file:///home/claude/app/genesis-live.html'+(sys.argv[2] if len(sys.argv)>2 else '')); await g.wait_for_timeout(9000); await g.screenshot(path='/tmp/tt/a1.png')
        for i,t in enumerate(['Controls','Evolve','Map','Measure']):
            await g.tap(f'nav button:has-text("{t}")'); await g.wait_for_timeout(2500); await g.screenshot(path=f'/tmp/tt/a{i+2}.png')
        print(await g.evaluate("[S.name,V.sets.map(s=>s.n),V.sub,V.res(),V.M,S.loc&&S.loc.pct]")); print('\n'.join(log[:20])); await b.close()
asyncio.run(main())
