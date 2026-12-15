import json,os
r=lambda f:open('src/'+f).read()
s=r('page.html')
for k,f in(('ENGINE','engine.js'),('TAKES','takes.js'),('WORKLET','worklet.js'),('WORKER','worker.js'),('PATCH','patch.js'),('CURVES','curves.js'),('APP','app.js')):
    assert s.count('/*'+k+'*/')==1; t=r(f); assert '</script' not in t; s=s.replace('/*'+k+'*/',t)
s=s.replace('/*PRESETS*/','const LEVEL='+open('src/level.json').read()+';\n'+r('presets.js')); os.makedirs('dist',exist_ok=True); open('dist/index.html','w').write(s); print(len(s))
os.system('rm -rf dist/audio; cp -r audio dist/audio')
