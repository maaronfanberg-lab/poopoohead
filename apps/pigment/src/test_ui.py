import asyncio,json,sys,http.server,threading,functools
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
h=functools.partial(Q,directory='/home/claude/pig/dist')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),h); threading.Thread(target=srv.serve_forever,daemon=True).start()
R=[]
def ok(n,c,m=''): R.append(bool(c)); print('pass' if c else 'FAIL',n,m)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    c=await b.new_context(viewport={'width':375,'height':590},device_scale_factor=2,has_touch=True,is_mobile=True); p=await c.new_page(); errs=[]
    p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'fonts' not in m.text and 'ERR_' not in m.text and '404' not in m.text else None)
    await p.goto('http://127.0.0.1:8123/'); await p.wait_for_timeout(2500); await p.screenshot(path='/tmp/s0.png')
    await p.tap('#go'); await p.wait_for_timeout(4500); st=await p.evaluate('__pig.st'); ok('sound runs',st['ng']>3 and st['voices']>=1,json.dumps({k:st[k] for k in('ng','voices','load')})); await p.screenshot(path='/tmp/s1.png')
    ok('no sideways scroll',await p.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    # grid
    bx=await p.locator('#cv').bounding_box(); n0=await p.evaluate('__pig.P.cells.filter(x=>x).length'); await p.touchscreen.tap(bx['x']+bx['width']*.94,bx['y']+bx['height']*.94); ok('tap paints a cell',await p.evaluate('__pig.P.cells[63]')==1)
    await p.touchscreen.tap(bx['x']+bx['width']*.94,bx['y']+bx['height']*.94); ok('tap again lifts it',await p.evaluate('__pig.P.cells[63]')==0)
    await p.wait_for_timeout(500)
    # curves
    await p.locator('#tabs button',has_text='Motion').tap(); await p.wait_for_timeout(300); await p.locator('#panel button',has_text='Map for me').tap(); await p.wait_for_timeout(1500)
    L=lambda:p.evaluate('JSON.stringify(__pig.P.lanes.map(l=>l.d))'); nl=await p.evaluate('__pig.P.lanes.length'); ok('map makes lanes',nl>=4,nl); await p.screenshot(path='/tmp/k1.png')
    ink=await p.evaluate("[...document.querySelectorAll('.ln canvas')].map(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n/(d.length/4)})"); ok('every lane is drawn',min(ink)>.05,f'least {min(ink):.2f}')
    dead=[]
    for n in ['Chaos','Neuro','Steps','Mirror','Drift','Bloom','Prism','Mutate','Shuffle']:
      a=await L(); await p.locator('#panel button',has_text=n).first.tap(); await p.wait_for_timeout(150)
      if a==await L(): dead.append(n)
    ok('nine curve buttons change lanes',not dead,str(dead)); await p.locator('#panel button',has_text='Neuro').tap(); await p.wait_for_timeout(900)
    s1=await p.evaluate('__pig.st.ly.slice(0,4)'); await p.wait_for_timeout(700); s2=await p.evaluate('__pig.st.ly.slice(0,4)'); ok('lanes are running',s1!=s2,str([round(x,2) for x in s2]))
    await p.locator('.ln.s canvas').scroll_into_view_if_needed(); a=await L(); await p.locator('.ln.s canvas').click(position={'x':100,'y':30}); ok('tap edits the curve',a!=await L()); await p.screenshot(path='/tmp/k2.png')
    for t in ('Lowest','Highest','Depth','Smooth','Bloom spread'):
      a=await p.evaluate('JSON.stringify(__pig.P)'); r=p.locator('#panel .row',has_text=t); await r.locator('button').nth(1 if t=='Smooth' else 0).click(); ok('lane '+t,a!=await p.evaluate('JSON.stringify(__pig.P)'),await r.locator('b').inner_text())
    await p.locator('#panel button',has_text='Map by touch').scroll_into_view_if_needed(); await p.locator('#panel button',has_text='Map by touch').tap(); await p.locator('#tabs button',has_text='FX').tap(); await p.wait_for_timeout(300); await p.screenshot(path='/tmp/k3.png'); await p.locator('#panel .row span',has_text='Flange').tap(); ok('map by touch',await p.evaluate("__pig.P.lanes.some(l=>l.t==='chFb')")); await p.locator('#tabs button',has_text='Motion').tap(); await p.locator('#panel button',has_text='Tap any control').tap()
    ok('curves fit',await p.evaluate("(()=>{const q=document.querySelector('#panel');return q.scrollWidth<=q.clientWidth})()")); await p.locator('#panel button',has_text='Clear lanes').tap(); await p.locator('#panel button',has_text='Modulators').tap()
    tabs=['Grains','Voice','Motion','FX','Tracks','Takes']; tot=0; bad=[]
    for t in tabs:
      await p.locator('#tabs button',has_text=t).first.tap(); await p.wait_for_timeout(6500 if t=='Takes' else 300); await p.screenshot(path=f'/tmp/t_{t}.png')
      small=await p.evaluate("[...document.querySelectorAll('button,select')].filter(b=>b.offsetParent&&(b.offsetHeight<43.5||b.offsetWidth<40)).map(b=>b.textContent.slice(0,12)+b.offsetWidth+'x'+b.offsetHeight)"); ok(t+' targets',not small,str(small[:5]))
      ok(t+' fits',await p.evaluate("(()=>{const q=document.querySelector('#panel');return q.scrollWidth<=q.clientWidth})()"))
      if t in('Takes','Tracks'):continue
      for r in range(await p.locator('#panel .row:not(.off)').count()):
        row=p.locator('#panel .row:not(.off)').nth(r); lab=await row.locator('span').inner_text()
        j=lambda:p.evaluate('JSON.stringify(__pig.P)'); a=await j(); bb=row.locator('button'); v0=await row.locator('b').inner_text(); await bb.nth(1).click(); x=await j(); await bb.nth(0).click(); await bb.nth(0).click(); y=await j(); tot+=1
        if x==a and y==a: bad.append(t+':'+lab)
        w=await row.locator('.tr').bounding_box()
        if w: 
          await row.locator('.tr').click(position={'x':w['width']*.3,'y':20}); z=await j()
          if z==y: bad.append(t+':'+lab+' bar')
    ok(f'{tot} rows respond to -, + and tap',not bad,str(bad))
    sc=await p.evaluate('({r:__pig.S.ready,b:__pig.S.det,n:__pig.S.takes.map(t=>t&&t.map.filter((x,i)=>x!==i).length+"/"+t.map.length)})'); ok('takes are cut',sc['r'],json.dumps(sc))
    await p.locator('.tk button').first.tap(); await p.wait_for_timeout(1500); a=await p.evaluate('__pig.st.tp'); await p.wait_for_timeout(1000); d=(await p.evaluate('__pig.st.tp'))-a; ok('clock moves',await p.locator('#clk').inner_text()!='00:00',await p.locator('#clk').inner_text()); ok('take plays',abs(d-1)<.15,f'{d:.2f}s per s'); await p.screenshot(path='/tmp/t_Takes2.png')
    await p.locator('#panel').evaluate('e=>e.scrollTop=9999'); await p.wait_for_timeout(200); await p.screenshot(path='/tmp/t_Takes3.png')
    await p.locator('.tk button',has_text='Paint').nth(1).tap(); await p.wait_for_timeout(3000); ok('take painted over columns',await p.evaluate("__pig.T.every(t=>t.own&&t.name.startsWith('Take 2'))")); await p.screenshot(path='/tmp/s2.png')
    await p.tap('#sv'); await p.wait_for_timeout(2500); ok('saved with own audio',await p.evaluate("__pig.P.name")=='Mine 1')
    await p.reload(); await p.wait_for_timeout(4000); ok('reopens with own audio',await p.evaluate("__pig.P.name+__pig.T.filter(t=>t&&t.own).length")=='Mine 18')
    await p.tap('#go'); await p.wait_for_timeout(1500)
    for k in range(14):
      await p.tap('#nx'); await p.wait_for_timeout(1800); q=await p.evaluate('[__pig.P.name,__pig.st.ng,__pig.st.load,__pig.T.every(Boolean)]'); ok('canvas',q[1]>0 and q[3] or q[0]=='Blank canvas',str(q))
      if k in(2,5): await p.screenshot(path=f'/tmp/c{k}.png')
    for k in range(8): await p.locator('#panel button',has_text='Surprise').tap(); await p.wait_for_timeout(700)
    await p.wait_for_timeout(1500); ok('surprises sound',await p.evaluate('__pig.st.ng')>0); await p.screenshot(path='/tmp/s3.png')
    # file load
    await p.locator('#tabs button',has_text='Tracks').tap(); await p.set_input_files('#fi','/tmp/d.wav'); await p.wait_for_timeout(2500); ok('file loads into a column',await p.evaluate("__pig.T[0].name+(__pig.T[0].L.length/48000).toFixed(1)")=='d10.9')
    await p.locator('#rs').tap(); await p.wait_for_timeout(1500); await p.locator('#rs').tap(); await p.wait_for_timeout(1500); ok('resample',await p.evaluate("__pig.T[0].name")=='Resampled',str(await p.evaluate("[__pig.T[0].L.length/48000,Math.max(...__pig.T[0].L.slice(0,40000))]")))
    # scroll starting on a slider must not change it
    await p.locator('#tabs button',has_text='Grains').tap(); s=await p.evaluate('JSON.stringify(__pig.P.em)'); bb=await p.locator('.tr').nth(1).bounding_box(); cdp=await c.new_cdp_session(p); x,y=bb['x']+60,bb['y']+20
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for i in range(12): await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-i*9}]}); await p.wait_for_timeout(16)
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await p.wait_for_timeout(400); ok('scroll over a slider',await p.evaluate('JSON.stringify(__pig.P.em)')==s and await p.evaluate("document.querySelector('#panel').scrollTop")>30,str(await p.evaluate("document.querySelector('#panel').scrollTop")))
    ok('no page errors',not errs,str(errs[:4])); print(sum(R),'of',len(R)); await b.close()
asyncio.run(main())
