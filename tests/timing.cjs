const {chromium}=require("playwright-core"),path=require("path")
;(async()=>{
 const b=await chromium.launch({channel:"chrome",headless:true,args:["--enable-gpu","--mute-audio"]})
 try{
 for(const dir of process.argv.slice(2)){
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on("pageerror",e=>console.log(e.message.slice(0,240)))
 await p.addInitScript(()=>{
  window.durations=[]
  const log=n=>durations.push([n,Math.round(performance.now())])
  document.addEventListener('DOMContentLoaded',()=>log('dom'))
  addEventListener('load',()=>log('load'))
  Object.defineProperty(window,'raceWarm',{configurable:true,get(){return this.readyStateFlag},set(v){this.readyStateFlag=v;log('ready')}})
  const raf=window.requestAnimationFrame;let first=true;window.requestAnimationFrame=function(fn){if(first){log('animation');first=false}return raf.call(window,fn)}
 })
 await p.goto("file://"+path.resolve(dir,'dist/game.html'),{timeout:120000})
 await p.waitForFunction(()=>window.raceWarm,null,{timeout:120000})
 console.log(dir,await p.evaluate(()=>({t:durations,heap:Math.round(performance.memory.usedJSHeapSize/1e6),pg:renderer.info.programs.length})))
 await p.close()
 }
 }finally{await b.close()}
})().catch(console.error)
