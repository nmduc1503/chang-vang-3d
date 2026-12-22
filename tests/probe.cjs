const open=require('./base.cjs')
;(async()=>{let {p,b}=await open();try{
await p.keyboard.press('Escape');await p.locator('#go').click()
console.log(await p.evaluate(()=>cars.map(c=>!!c.parts)))
for(let step of [60,120])console.table(await p.evaluate(step=>{
let result=[];
for(let n=1;n<=5;n++){
chooseLevel(n);mode='restart';start();keys.add('ArrowUp');let x=0;
for(let i=0;mode==='race'&&i<step*150;i++){
let near=traffic.map(o=>o.userData).filter(t=>!t.done&&t.ahead<40);
let free=[-4.2,0,4.2].filter(v=>!near.some(t=>Math.abs(t.lane-v)<2.26));
if(free.length&&!free.includes(x))x=free.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
keys.delete('ArrowLeft');keys.delete('ArrowRight');
let dx=x-player.position.x-.12*sideSpeed;
if(Math.abs(dx)>.15)keys.add(dx<0?'ArrowLeft':'ArrowRight');
update(1/step);
}
result.push({n,step,passed,time:time.toFixed(1),hits,shiftsMade,dist,title:by('headline').textContent})
}
return result},step))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
