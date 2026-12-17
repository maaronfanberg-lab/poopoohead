import asyncio,sys,time
from playwright.async_api import async_playwright
F=0
def ok(n,c,m=''):
    global F
    if not c:F+=1
    print('PASS' if c else 'FAIL',n,m)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        c=await b.new_context(viewport={'width':375,'height':553},has_touch=True,is_mobile=True);g=await c.new_page();er=[]
        g.on('console',lambda m:er.append(m.text) if m.type=='error' else None);g.on('pageerror',lambda e:er.append('PAGE '+str(e)))
        await g.goto('file:///home/claude/poopoohead/apps/halation.html');await g.wait_for_timeout(700);await g.tap('#go');await g.wait_for_timeout(600)
        await g.evaluate("()=>{for(const n of [36,48,55,63,74])__h.send({on:n,v:.9})}");await g.wait_for_timeout(5000)
        r=await g.evaluate("""()=>{const L=__h.lens(),gl=L.g,w=360,h=240,out=[];const grab=v=>{L.render(__h.ST,v,w,h,0,true);const p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
         const base={...__h.lensVals()},hot={Lsk:.8,Lgh:.8,Lbl:.6,Lvl:.4};const d=(a,b)=>{let s=0,n=0;for(let i=0;i<a.length;i++)if(i%4<3){const e=Math.abs(a[i]-b[i]);s+=e;if(e>6)n++}return[s/(w*h*3),n/(w*h*3)]};
         for(const p of __h.LENS){const vs=p.e?p.opts.map((_,i)=>i):[p.min,p.max];const im=vs.map(v=>grab({...base,...hot,Lgr:0,...(p.id==='Lfc'?{Lap:1.2}:{}),[p.id]:v}));let m=[1e9,1e9];for(let i=1;i<im.length;i++){const q=d(im[i-1],im[i]);if(q[1]<m[1])m=q}out.push([p.id,+m[0].toFixed(2),+(m[1]*100).toFixed(1)])}
         const a=grab(base),b2=grab(base);out.push(['same',d(a,b2)[0]]);return out}""")
        weak=[x for x in r[:-1] if x[2]<1.5];ok('every lens control visibly changes the picture',not weak,str(weak)+' least '+str(min(r[:-1],key=lambda x:x[2])));ok('picture deterministic',r[-1][1]==0,str(r[-1]))
        # every page of controls: tiles render, plus/minus/middle all land in val
        n=await g.evaluate("""async()=>{const bad=[];let n=0,seen=new Set();const G=__h.GR;for(const a in G)for(const s in G[a]){for(const md of [0,1,4,9]){if(/Wave|Insert|Filter|Arp|Chord/.test(s)){__h.set(__h.IX.wMod,md);__h.set(__h.IX.bMod,md);__h.set(__h.IX.iT,1+md%4);__h.set(__h.IX.q1T,md%8||1);__h.set(__h.IX.q2T,1+md%7);__h.set(__h.IX.cH,1+md);__h.set(__h.IX.pM,1+md%5)}else if(md>0)continue;
         __h.go(a,s);const ids=[...document.querySelectorAll('#panel .c[data-id]')].map(e=>e.dataset.id);for(const id of ids){seen.add(id);const q=k=>document.querySelector('#panel .c[data-id="'+id+'"]').children[k];const i=__h.IX[id],keep=__h.val[i];if(q(0).offsetHeight<44||q(0).offsetWidth<43)bad.push(id+' small');const v0=__h.val[i];q(2).click();const v1=__h.val[i];__h.set(i,v1);let t=document.querySelector('#panel .c[data-id="'+id+'"]');if(!t)continue;q(0).click();q(0)&&q(0).click();const v2=__h.val[i];if(v1===v0&&v2===v1)bad.push(id);n++;if(document.querySelector('#panel .c[data-id="'+id+'"] b').textContent.match(/NaN|undefined/))bad.push(id+' text');__h.set(i,keep)}}}
         const miss=__h.LIST.filter(p=>!seen.has(p.id)&&!/^(vFrz|trim|m\\dv\\d|sq\\d+)$/.test(p.id)).map(p=>p.id);return{n,bad,miss}}""")
        ok('every control reachable and moves',not n['bad'] and not n['miss'],str(n))
        # scroll that starts on a button
        await g.evaluate("__h.load(0);__h.go('Space','Void')");await g.wait_for_timeout(300)
        bx=await g.evaluate("(()=>{const r=document.querySelector('#panel .c[data-id]').children[1].getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()")
        v0=await g.evaluate("JSON.stringify(Array.from(__h.val))");cd=await c.new_cdp_session(g)
        await cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bx[0],'y':bx[1]}]})
        for k in range(12):
            await cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':bx[0],'y':bx[1]-k*9}]});await g.wait_for_timeout(16)
        await cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});await g.wait_for_timeout(300)
        ok('scroll starting on a control scrolls and changes nothing',v0==await g.evaluate("JSON.stringify(Array.from(__h.val))") and await g.evaluate("document.getElementById('panel').scrollTop>20"))
        # overflow
        ov=await g.evaluate("""()=>{const o=[];for(const a in __h.GR)for(const s in __h.GR[a]){__h.go(a,s);const P=document.getElementById('panel');if(P.scrollWidth>P.clientWidth+1)o.push(s)}return o}""");ok('nothing wider than the phone',not ov,str(ov))
        # morph + undo + save
        await g.evaluate("__h.load(0);__h.go('Sounds','Morph')");await g.wait_for_timeout(200)
        a=await g.evaluate("__h.val[__h.IX.vMix]");await g.evaluate("[...document.querySelectorAll('#panel .l button')].find(b=>b.textContent==='Void').click()");await g.wait_for_timeout(2500)
        z=await g.evaluate("[__h.val[__h.IX.vMix],__h.mp[0],__h.mp[1]]");ok('morph glides to a corner',z[1]==1 and z[2]==1 and z[0]>a+.2,str((a,z)))
        await g.tap('#undo');await g.wait_for_timeout(400);ok('undo returns',abs(await g.evaluate("__h.val[__h.IX.vMix]")-a)<.01)
        await g.evaluate("__h.set(__h.IX.tRad,40);__h.go('Sounds','Saved');document.querySelectorAll('#panel .c')[0].children[1].click();__h.load(5);__h.go('Sounds','Saved');document.querySelectorAll('#panel .c')[0].children[0].click()");ok('save and recall',abs(await g.evaluate("__h.val[__h.IX.tRad]")-40)<.1)
        await g.wait_for_timeout(600);await g.reload();await g.wait_for_timeout(800);ok('remembered after reload',abs(await g.evaluate("__h.val[__h.IX.tRad]")-40)<.1)
        # tiny taps on keyboard then all sounds live, notes end
        await g.tap('#go');await g.wait_for_timeout(500);q=[]
        for k in range(30):
            await g.evaluate(f"__h.load({k});__h.send({{on:52,v:.9}})");await g.wait_for_timeout(450)
            l=await g.evaluate("(()=>{const f=new Float32Array(4096);__h.anL().getFloatTimeDomainData(f);let m=0;for(const x of f)m=Math.max(m,Math.abs(x));return m})()");await g.evaluate("__h.send({off:52})")
            if not (0<l<=.9):q.append((k,l))
        ok('all 30 sounds play live',not q,str(q))
        bx=await g.evaluate("(()=>{const r=document.getElementById('keys').getBoundingClientRect();return[r.x+20,r.bottom-12]})()");await g.evaluate("__h.load(0)");await cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bx[0],'y':bx[1]}]});await g.wait_for_timeout(250);h=await g.evaluate("__h.info.n.length");await cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});await g.wait_for_timeout(250);ok('keys press and release',h==1 and await g.evaluate("__h.info.n.length")==0)
        await g.tap('#go');await g.wait_for_timeout(300);await g.tap('#shot');await g.wait_for_timeout(6000);s=await g.evaluate("[document.getElementById('simg').naturalWidth,document.getElementById('simg').naturalHeight,document.getElementById('still').hidden]");ok('still picture',max(s[:2])>=2500 and not s[2],str(s));await g.tap('#sx')
        er2=[e for e in er if 'ERR_' not in e and 'fonts' not in e];ok('no errors',not er2,str(er2[:4]))
        await g.tap('#go')
        for i,(a,s) in enumerate([('Sounds','Rack'),('Tubes','Tubes'),('Motion','Riff'),('Sounds','Morph')]):
            await g.evaluate(f"__h.go('{a}','{s}')");await g.wait_for_timeout(900);await g.screenshot(path=f'/tmp/b{i}.png')
        await b.close();print(F,'failed')
asyncio.run(main())
