const open=require('./base.cjs'),tag=process.argv[2]||'retest-'
;(async()=>{
 const {b,p}=await open(),shot=n=>p.screenshot({path:'artifacts/'+tag+n+'.jpg',quality:94})
 try{
 console.log('ready ms',await p.evaluate(()=>Math.round(performance.now())))
 await p.keyboard.press('Escape')
 await p.waitForTimeout(450);await shot('garage')
 await p.locator('#go').click()
 console.log(await p.evaluate(()=>{
 const count=(o)=>{let n=0,v=0; o.traverseVisible(m=>{if(m.isMesh){n++;v+=(m.geometry.index||m.geometry.attributes.position).count/3}});return [n,Math.round(v)]}
 return {revision:THREE.REVISION,tone:renderer.toneMapping,light:light.shadow.camera.projectionMatrix.elements[0],player:count(player),traffic:traffic.map(o=>count(o)),ready:cars.map(c=>!!c.parts)}
 }))
 if(!process.env.FAST){
 for(let i=1;i<=5;i++)console.log(await p.evaluate(async n=>{
   chooseLevel(n);mode='restart';start();keys.add('ArrowUp');
   const stamps=[],calls=[],tris=[]
   await new Promise(res=>{function next(t){
     if(time>.65){stamps.push(t);calls.push(renderer.info.render.calls);tris.push(renderer.info.render.triangles)}
     if(stamps.length>=181||time>9)res();else requestAnimationFrame(next)
   }requestAnimationFrame(next)})
   const d=stamps.slice(1).map((v,i)=>v-stamps[i]).sort((a,b)=>a-b)
   const avg=a=>Math.round(a.reduce((a,v)=>a+v)/a.length)
   return {n,fps:+(1000*d.length/(stamps.at(-1)-stamps[0])).toFixed(1),p95:+d[Math.floor(.95*d.length)].toFixed(2),calls:avg(calls),tri:avg(tris),dpr:renderer.getPixelRatio(),hits,passed}
 },i))
 }
 await p.evaluate(()=>{window.sim=update;update=()=>{};keys.clear();renderer.setPixelRatio(1);adaptResolution=()=>{}})
 for (const [name,n,d,view,lightType,car] of [['bridge',1,34,0,'dusk',0],['oldtown',2,380,0,'dusk',1],['hill',3,121,0,'dusk',2],['city',4,3150,0,'dusk',3],['tunnel',5,83,0,'dusk',6],['dash',1,410,1,'dusk',0],['night',2,222,0,'night',0],['day',1,122,0,'day',3],['sea',5,3950,0,'dusk',0]]){
 await p.evaluate(({n,d,view,lightType,car})=>{
 lighting=lightType;chooseLevel(n);mode='restart';start();switchView(view);dist=d;time=d/44;velocity=44;passed=Math.floor(d/90);motionTime=time;clock=time;
 const order=[car,...traffic.map((_,i)=>i).filter(i=>i!==car)]
 order.forEach((i,k)=>{const t=traffic[i].userData;t.ahead=[8,32,54,79,103][k]||177+k*22;t.lane=[4.2,-4.2,0,4.2,-4.2][k%5]})
 window.sim(0);lineTime=0;drawInstruments(0)
 },{n,d,view,lightType,car})
 await p.waitForTimeout(370);await shot(name)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
