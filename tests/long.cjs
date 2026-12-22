const open=require("./base.cjs"),assert=require("node:assert/strict")
;(async()=>{
 const {p,b}=await open()
 try {
 const shot=async n=>p.screenshot({path:'artifacts/'+n+'.jpg',quality:92})
 await p.keyboard.press("Escape")
 await p.locator('[data-level="5"]').click()
 await p.locator("#go").click()
 const results=await p.evaluate(()=>new Promise(resolve=>{
 let frames=[],before=0,target=0;
 const lanes=[-4.2,0,4.2]
 keys.add('ArrowUp')
 function next(t) {
   if(before)frames.push(t-before);before=t
   if(mode!=='race'||time>150) {
     const secs=frames.reduce((a,b)=>a+b)/1000
     frames.sort((a,b)=>a-b)
     resolve({mode,dist,hits,time,passed,score:score(),result:by('headline').textContent,frames:frames.length,fps:frames.length/secs,p95:frames[Math.floor(.95*frames.length)],pixelRatio:renderer.getPixelRatio()})
     return
   }
   const close=traffic.map(o=>o.userData).filter(t=>(!t.done || (t.hit&&t.ahead>0))&&t.ahead<40)
   if(close.some(t=>Math.abs(t.lane-target)<2.26)) {
     const gaps=lanes.filter(x=>!close.some(t=>Math.abs(x-t.lane)<2.26))
     if(gaps.length)target=gaps.sort((x,y)=>Math.abs(x-target)-Math.abs(y-target))[0]
   }
   keys.delete('ArrowLeft');keys.delete('ArrowRight')
   const dx=target-player.position.x-.12*sideSpeed;
   if(Math.abs(dx)>.15)keys.add(dx<0?'ArrowLeft':'ArrowRight')
   requestAnimationFrame(next)
 }
 requestAnimationFrame(next)
 }))
 console.log('live',results)
 await p.waitForTimeout(940);await shot('longfinish')
 assert.equal(results.result,'Vô địch!')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
