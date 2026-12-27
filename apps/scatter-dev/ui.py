import sys,time,json
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 375;H=int(sys.argv[2]) if len(sys.argv)>2 else 667
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2,is_mobile=True,has_touch=True);pg=c.new_page();err=[]
    pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8791/scatter.html');pg.wait_for_function('typeof pat==="object"&&Object.keys(pat).length>=8',timeout=20000);time.sleep(.5)
    pg.tap('#play');time.sleep(2.5)
    print('worklet',pg.evaluate('!!(node&&node.port)'),'state',pg.evaluate('ac.state'),'load',pg.evaluate('T.ld'),'peak',pg.evaluate('T.pk'),'hits',pg.evaluate('T.h.reduce((a,b)=>a+b)'))
    for t in ['Beat','Sound','Patch','Mix','Live']:
        pg.tap(f'[data-t="{t}"]');time.sleep(.5);pg.screenshot(path=f's_{W}_{t}.png');pg.screenshot(path=f'f_{W}_{t}.png',full_page=True)
        o=pg.evaluate('''()=>{const w=innerWidth,r=[];document.querySelectorAll("button,span,b,i,h2").forEach(e=>{const q=e.getBoundingClientRect();if(q.width&&(q.right>w+1||q.left<-1))r.push(e.textContent.slice(0,20));if((e.tagName==="BUTTON"||e.parentElement.className==="st")&&e.scrollWidth>e.clientWidth+1)r.push("clip:"+e.textContent.slice(0,24)+" "+e.scrollWidth+">"+e.clientWidth)});return {sw:document.documentElement.scrollWidth,r:[...new Set(r)].slice(0,12)}}''')
        print(t,o)
    pg.tap('[data-t="Sound"]');pg.tap('[data-kn="I3.lp"]');time.sleep(.3);pg.screenshot(path=f's_{W}_Dock.png')
    pg.tap('[data-a="snd"]');time.sleep(.4);pg.screenshot(path=f's_{W}_Map.png')
    print('errors',err)
    b.close()
