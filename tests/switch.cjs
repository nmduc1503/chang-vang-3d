const open=require('./base.cjs'),assert=require('node:assert/strict')
;(async()=>{const {p,b}=await open();try{
p.on('console',m=>{if(m.text().startsWith('frame-gap'))console.log(m.text())})
const click=s=>p.locator(s).click({timeout:4000}), shot=n=>process.env.MEASURE?Promise.resolve():p.screenshot({path:'artifacts/'+n+'.jpg',quality:89})
await p.keyboard.press('Escape')
await click('#fit')
await p.evaluate(()=>{window.samp=[];window.fn=t=>{if(samp.length && t-samp.at(-1)>40)console.log('frame-gap',t-samp.at(-1),mode,time,hits,viewIndex);samp.push(t);requestAnimationFrame(fn)};requestAnimationFrame(fn)})
const stats=async label=>console.log(label,await p.evaluate(()=>{const samples=samp.splice(0);const a=samples.slice(1).map((t,i)=>t-samples[i]).sort((a,b)=>a-b);return [a.length,a[Math.floor(.95*a.length)],a.at(-1)]}))
for(const n of ['lam','khoi','mai','nam','yen','huy']){
await click('[data-pilot="'+n+'"]')
await p.waitForTimeout(240)
assert.equal(await p.evaluate(()=>activePilot().pilot),n)
}
for(const o of ['formal','tee','shirt','original','sprint','grid','touring']){await p.selectOption('#outfit',o);await p.waitForTimeout(100)}
await stats('pilots')
await shot('pilot');await click('#zoomFit');await p.waitForTimeout(350);await shot('zoom');await click('#readyFit')
for(const i of [1,2,0,1,2,0]){await p.locator('#choices button').nth(i).click();await p.waitForFunction(i=>selected===i&&!loadingCar,i);await p.waitForTimeout(200)}
await stats('cars');await shot('lobby')
await click('#go');await p.waitForTimeout(550);await stats('start')
for(let i=0;i<10;i++){await p.keyboard.press('c');await p.waitForTimeout(260);assert.equal(await p.evaluate(()=>viewIndex),1-i%2)}
await stats('camera')
console.log(await p.evaluate(()=>[viewIndex,renderer.info.memory,renderer.getContext().getError()]))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
