const open=require('./base.cjs')
;(async()=>{const {p,b}=await open(true);try{
await p.setViewportSize({width:960,height:620})
for(let i=0;i<15;i++){
 if(i)await p.keyboard.press('ArrowRight')
 await p.waitForTimeout(620)
 console.log(await p.evaluate(()=>[page+1,selected,cars[selected].object.parent===player,renderer.info.render.calls,renderer.getContext().getError()]))
 await p.screenshot({path:'artifacts/slide'+(i+1)+'.jpg',quality:88})
}
await p.keyboard.press('Home');await p.evaluate(()=>setPage(3))
for(let j=0;j<3;j++){await p.waitForTimeout(j?4000:300);console.log('garage',await p.evaluate(()=>[selected,by("deckVehicle").textContent]))}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
