import asyncio,subprocess
from playwright.async_api import async_playwright
F=0
def ok(n,c,m=''):
    global F
    if not c:F+=1
    print('PASS' if c else 'FAIL',n,m)
async def main():
    srv=subprocess.Popen(['python3','-m','http.server','8766','-d','/home/claude/poopoohead/apps'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);await asyncio.sleep(.8)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        c=await b.new_context(viewport={'width':375,'height':553},has_touch=True,is_mobile=True);g=await c.new_page();er=[]
        g.on('console',lambda m:er.append(m.text) if m.type=='error' else None);g.on('pageerror',lambda e:er.append('PAGE '+str(e)))
        await g.goto('http://localhost:8766/halation.html');await g.wait_for_timeout(700)
        ok('no keyboard left',await g.evaluate("!document.getElementById('keys')&&!/Oct|Hold|Keys/.test(document.getElementById('foot').textContent)"))
        pk="(()=>{const f=new Float32Array(4096);__h.anL().getFloatTimeDomainData(f);let m=0;for(const x of f)m=Math.max(m,Math.abs(x));return m})()"
        await g.tap('#go');await g.wait_for_timeout(7000)
        ok('one tap and it plays itself',await g.evaluate("__h.playing&&__h.info.n.length>0&&__h.info.tb.length>0") and await g.evaluate(pk)>.005,str(await g.evaluate("[__h.info.n.length,__h.info.cap,__h.mp]")))
        await g.screenshot(path='/tmp/c0.png')
        await g.tap('#play');await g.wait_for_timeout(2600);ok('pause stops sound',await g.evaluate("__h.ac.state")=='suspended');await g.tap('#play');await g.wait_for_timeout(900);ok('play resumes',await g.evaluate("__h.ac.state")=='running')
        m0=await g.evaluate("__h.mp.slice()");await g.wait_for_timeout(4000);m1=await g.evaluate("__h.mp.slice()");ok('sound drifts by itself',abs(m0[0]-m1[0])+abs(m0[1]-m1[1])>.01,str((m0,m1)))
        # travel
        n0=await g.evaluate("document.getElementById('name').textContent");await g.evaluate("__h.travel()");mx=0
        for i in range(20):
            await g.wait_for_timeout(1000);mx=max(mx,await g.evaluate(pk))
        ok('travels to another sound',await g.evaluate("document.getElementById('name').textContent")!=n0 and await g.evaluate("__h.info.n.length>0") and mx<=.9,n0+' -> '+await g.evaluate("document.getElementById('name').textContent"))
        n=await g.evaluate("""async()=>{const bad=[];let n=0,seen=new Set();const G=__h.GR;for(const a in G)for(const s in G[a]){for(const md of [0,1,4,9]){if(/Wave|Insert|Filter|Arp|Chord/.test(s)){__h.set(__h.IX.wMod,md);__h.set(__h.IX.bMod,md);__h.set(__h.IX.iT,1+md%4);__h.set(__h.IX.q1T,md%8||1);__h.set(__h.IX.q2T,1+md%7);__h.set(__h.IX.cH,1+md);__h.set(__h.IX.pM,1+md%5)}else if(md>0)continue;
         __h.go(a,s);const ids=[...document.querySelectorAll('#panel .c[data-id]')].map(e=>e.dataset.id);for(const id of ids){seen.add(id);const q=k=>document.querySelector('#panel .c[data-id="'+id+'"]').children[k];const i=__h.IX[id],keep=__h.val[i];if(q(0).offsetHeight<44||q(0).offsetWidth<43)bad.push(id+' small');const v0=__h.val[i];q(2).click();const v1=__h.val[i];let t=document.querySelector('#panel .c[data-id="'+id+'"]');if(!t)continue;q(0).click();q(0)&&q(0).click();const v2=__h.val[i];if(v1===v0&&v2===v1)bad.push(id);n++;if(document.querySelector('#panel .c[data-id="'+id+'"] b').textContent.match(/NaN|undefined/))bad.push(id+' text');__h.set(i,keep)}}}
         const miss=__h.LIST.filter(p=>!seen.has(p.id)&&!/^(vFrz|trim|yOn|m\\dv\\d|sq\\d+)$/.test(p.id)).map(p=>p.id);return{n,bad,miss}}""")
        ok('every control reachable and moves',not n['bad'] and not n['miss'],str(n))
        await g.evaluate("__h.load(0);__h.go('Space','Void')");await g.wait_for_timeout(300)
        bx=await g.evaluate("(()=>{const r=document.querySelector('#panel .c[data-id]').children[0].getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()")
        await g.evaluate("window.__s=0;document.getElementById('panel').addEventListener('click',()=>__s++,true)");cd=await c.new_cdp_session(g)
        await cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bx[0],'y':bx[1]}]})
        for k in range(12):
            await cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':bx[0],'y':bx[1]-k*9}]});await g.wait_for_timeout(16)
        await cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});await g.wait_for_timeout(300)
        ok('scroll starting on a control only scrolls',await g.evaluate("__s===0&&document.getElementById('panel').scrollTop>20"))
        ov=await g.evaluate("""()=>{const o=[];for(const a in __h.GR)for(const s in __h.GR[a]){__h.go(a,s);const P=document.getElementById('panel');if(P.scrollWidth>P.clientWidth+1)o.push(s)}return o}""");ok('nothing wider than the phone',not ov,str(ov))
        await g.evaluate("__h.set(__h.IX.yPc,1);__h.set(__h.IX.tRad,40);__h.go('Sounds','Saved');document.querySelectorAll('#panel .c')[0].children[1].click();__h.load(5);__h.go('Sounds','Saved');document.querySelectorAll('#panel .c')[0].children[0].click()");ok('save and recall',await g.evaluate("Math.abs(__h.val[__h.IX.yPc]-1)<.01"))
        await g.wait_for_timeout(600);await g.reload();await g.wait_for_timeout(800);ok('remembered after reload',await g.evaluate("Math.abs(__h.val[__h.IX.yPc]-1)<.01"));await g.evaluate("localStorage.clear()")
        await g.tap('#go');await g.wait_for_timeout(1500);q=[]
        for k in range(30):
            await g.evaluate(f"__h.load({k})");await g.wait_for_timeout(1300);l=await g.evaluate(pk)
            if not (0.0005<l<=.9):q.append((k,l))
        ok('all 30 sounds play themselves',not q,str(q))
        await g.evaluate("__h.load(0)");await g.tap('#newp');await g.wait_for_timeout(700);ok('new path keeps playing',await g.evaluate("__h.playing"))
        await g.tap('#full');await g.wait_for_timeout(6000);await g.screenshot(path='/tmp/c1.png');await g.tap('#shot');await g.wait_for_timeout(6000);s=await g.evaluate("[document.getElementById('simg').naturalWidth,document.getElementById('still').hidden]");ok('still picture',s[0]>=1500 and not s[1],str(s));await g.tap('#sx')
        await g.tap('#full')
        for i,(a,s) in enumerate([('Sounds','Path'),('Sounds','Browse')]):
            await g.evaluate(f"__h.go('{a}','{s}')");await g.wait_for_timeout(2500);await g.screenshot(path=f'/tmp/c{i+2}.png')
        e2=[e for e in er if 'ERR_' not in e and 'fonts' not in e and '404' not in e];ok('no errors',not e2,str(e2[:4]));await b.close();srv.kill();print(F,'failed')
asyncio.run(main())
