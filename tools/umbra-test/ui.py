import sys
from playwright.sync_api import sync_playwright as P
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':375,'height':553},device_scale_factor=2,has_touch=True,is_mobile=True);g=c.new_page();er=[]
    g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:m.type=='error' and er.append(m.text))
    g.goto('http://localhost:8123/umbra.html',wait_until='domcontentloaded');g.wait_for_timeout(500);g.screenshot(path='s0.png')
    k=g.locator('#keys').bounding_box();cd=c.new_cdp_session(g)
    def T(t,pts):cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    g.touchscreen.tap(180,120);g.wait_for_timeout(1500);print(er,g.inner_text('#go'),g.evaluate('__u.ac.state+__u.ac.currentTime'),g.evaluate('isSecureContext'))
    Y=k['y']+k['height']*.85;pts=[(20,Y),(95,Y),(170,Y)]
    T('touchStart',pts);g.wait_for_timeout(300);print('3 fingers ->',g.evaluate('__u.info&&__u.info.n'),g.evaluate('__u.ac.state'))
    g.wait_for_timeout(4000);g.screenshot(path='s1.png');T('touchEnd',[]);g.wait_for_timeout(300);print('released ->',g.evaluate('__u.info.n'),'dust',g.evaluate('__u.dust.length'),'cap',g.evaluate('__u.info.cap'))
    # every control: renders, + and - and tap change value
    ids=g.evaluate('__u.LIST.map(p=>p.id)');seen=set();bad=[];small=0
    for t in g.locator('#tabs button').all():
        t.evaluate('e=>e.click()');g.wait_for_timeout(30)
        r=g.evaluate('''()=>{const o=[];for(const d of document.querySelectorAll('.c')){const id=d.dataset.id,i=__u.IX[id],[a,m,z]=d.children,v0=__u.val[i],p=__u.LIST[i],t0=m.querySelector('b').textContent;const q=[];a.click();q.push(__u.val[i]);const ta=m.querySelector('b').textContent;z.click();z.click();q.push(__u.val[i]);const b=m.getBoundingClientRect();m.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,clientX:b.left+b.width*(p.e?.5:(v0>(p.min+p.max)/2?.1:.9)),clientY:b.top+5}));q.push(__u.val[i]);const ba=a.getBoundingClientRect();o.push([id,new Set([v0,...q]).size>1,ta!==t0||m.querySelector('b').textContent!==t0,Math.min(ba.width,ba.height),m.querySelector('span').scrollWidth>m.querySelector('span').clientWidth+1||m.querySelector('b').scrollWidth>m.querySelector('b').clientWidth+1])}for(const s of document.querySelectorAll('.st button')){const b=s.getBoundingClientRect(),h=s.firstChild.style.height;s.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,clientX:b.left+2,clientY:b.top+b.height*.37}));const l=s.getAttribute('aria-label').match(/\\d/g);o.push(['m'+l[0]+'v'+(l[1]-1),s.firstChild.style.height!==h,true,44,false])}return o}''')
        for id,ch,tx,sz,ov in r:
            seen.add(id)
            if not ch or not tx or sz<44 or ov:bad.append((id,ch,tx,sz,ov))
    print('controls',len(ids),'missing',set(ids)-seen,'bad',bad)
    # scroll starting on + button must not change value
    g.evaluate("document.querySelectorAll('#tabs button')[8].click()");g.wait_for_timeout(50);v=g.evaluate('__u.val.slice()')
    q=g.locator('.c button').nth(5).bounding_box();x,y=q['x']+20,q['y']+20
    T('touchStart',[(x,y)])
    for i in range(1,12):T('touchMove',[(x,y-i*9)]);g.wait_for_timeout(16)
    T('touchEnd',[]);g.wait_for_timeout(300);print('scroll from button: moved',g.evaluate("document.getElementById('panel').scrollTop"),'values untouched',g.evaluate('__u.val.slice()')==v)
    g.screenshot(path='s2.png')
    g.evaluate('localStorage.clear()');g.locator('#quiet').tap();g.evaluate("document.querySelectorAll('#tabs button')[9].click()");g.evaluate("(()=>{const m=document.querySelector('[data-id=vol] .m'),b=m.getBoundingClientRect();m.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,clientX:b.left+b.width*.73,clientY:b.top+4}))})()")
    for i in range(10):
        g.locator('#next').tap();T('touchStart',[(95,Y)]);g.wait_for_timeout(2200);L=g.evaluate("(()=>{const a=new Float32Array(2048);__u.anL().getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))})()");print(g.inner_text('#name'),round(L,3),end=' | ');T('touchEnd',[])
    g.locator('#frz').tap();g.wait_for_timeout(1500);g.locator('#go').tap();g.wait_for_timeout(1500);g.screenshot(path='s3.png');g.locator('#go').tap()
    g.evaluate("document.querySelectorAll('#tabs button')[5].click()");g.wait_for_timeout(100);g.screenshot(path='s4.png')
    for _ in range(5):g.locator('#dice').tap();g.wait_for_timeout(100)
    g.locator('#quiet').tap();g.wait_for_timeout(700);print('\nsilence peak',g.evaluate("(()=>{const a=new Float32Array(2048);__u.anL().getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))})()"))
    print('hscroll',g.evaluate('document.documentElement.scrollWidth'));g.reload();g.wait_for_timeout(300);print('reload name',g.inner_text('#name'));print('errors',er);b.close()
