const {chromium}=require("playwright-core"),path=require("path"),fs=require("fs");
async function open(slide=false){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--no-first-run','--mute-audio']});
 const p=await b.newPage({viewport:process.env.HD?{width:1920,height:1080}:{width:1280,height:720}});
 p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,190))})
 p.on('pageerror',e=>console.error("ERROR",e.message.slice(0,240),e.stack?.slice(-350)))
 const dir=process.env.BASE||path.resolve(__dirname,"..");
 await p.goto('file://'+dir+'/dist/'+(slide?'slides':'game')+'.html',{timeout:90000});
 await p.waitForFunction(()=>window.raceWarm,null,{timeout:90000})
 console.log(await p.evaluate(()=>{const gl=renderer.getContext();return [mode,gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL),traffic.map(o=>o.userData.ready),selected]}))
 return {p,b}
}
module.exports=open;
