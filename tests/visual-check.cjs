// Kiểm tra bản HTML ngoại tuyến với Chrome và playwright-core đã có.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const fs = require('node:fs'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname,'..');
const runId = process.argv[2] || 'test-'+Date.now();
const dir = 'artifacts/'+runId;
const file = name => path.join(root,dir,name);
const save = (name,obj) => fs.writeFileSync(file(name),JSON.stringify(obj,null,2)+'\n');
const captures = ['ga','nitro','phanh','buong-lai','doc','ngang'].map((state,i) =>
  ({mode:i<4?'desktop':'mobile',state,report:dir+'/'+state+'.json'}));
const manifest = {version:1,runId,captures,artifacts:['dist/game.html','dist/slides.html']};
async function check(browser) {
  fs.mkdirSync(file(''),{recursive:true});
  save('../evidence.json',manifest);
  const p = await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  const pageErrors=[],consoleErrors=[],network=[];
  p.on('pageerror',e=>pageErrors.push(e.message.slice(0,300)));
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text().slice(0,400))});
  p.on('requestfailed',r=>network.push([r.url().slice(0,42),r.failure()?.errorText]));
  await p.goto(pathToFileURL(path.join(root,'dist/game.html')).href,{timeout:90000});
  await p.waitForFunction(()=>window.raceWarm,null,{timeout:90000});
  const key=k=>p.keyboard.press(k), wait=ms=>p.waitForTimeout(ms);
  const photo=name=>p.screenshot({path:file(name+'.jpg'),quality:91});
  async function capture(state){
    const item=captures.find(c=>c.state===state);
    const metrics=await p.evaluate(()=>{
      if(mode!=='race')throw Error(mode);
      renderer.render(scene,cam);
      const gl=renderer.getContext(), w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const pixels=new Uint8Array(w*h*4),hist=new Uint32Array(256);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      for(let i=0;i<pixels.length;i+=4)hist[(pixels[i]*.3+pixels[i+1]*.6+pixels[i+2]*.1)|0]++;
      let entropy=0;
      for(const n of hist)if(n){const prob=n/(w*h);entropy-=prob*Math.log2(prob)}
      const materials=new Set();
      scene.traverseVisible(m=>{if(m.material)materials.add(m.material)});
      const sizes=Array.from(by('pad').querySelectorAll('button'),b=>[b.offsetWidth,b.offsetHeight]);
      return {w,h,colorEntropyBits:entropy,glError:gl.getError(),level,mode,car:cars[selected].name,
        viewIndex,dist,boost,jetPower,jetMix,steering,fov:cam.fov,braking:keys.has('ArrowDown'),
        brakeIntensity:cars[selected].rearBrake?.value||cars[selected].tailLamps[0]?.emissiveIntensity,
        activeMaterials:materials.size, ...renderer.info.render,...renderer.info.memory,sizes};
    });
    await photo(state);
    const result={ok:metrics.colorEntropyBits>3&&!metrics.glError,metrics};
    save(state+'.json',{...item,requestedState:state,appliedState:state,runId,result,
      screenshotPath:dir+'/'+state+'.jpg',consoleErrors,pageErrors,network});
    console.log(state,metrics.car,metrics.w,metrics.h,metrics.colorEntropyBits.toFixed(2),metrics.triangles);
    assert(result.ok);
    return metrics;
  }
  await key('Escape');
  await p.waitForTimeout(350);
  const choice=i=>p.locator('#choices button').nth(i).click();
  const level=n=>p.locator('[data-level="'+n+'"]').click();
  const audio=()=>p.evaluate(()=>{
    const buf=new Float32Array(sound.meter.fftSize);
    sound.meter.getFloatTimeDomainData(buf);
    return Math.max(...buf.map(Math.abs));
  });
  for(const i of [0,1,2]) {
    await choice(i);
    await p.waitForFunction(n=>selected===n&&!loadingCar,i);
    await level([1,5,2][i]);
    await p.locator('#go').click();
    await p.waitForFunction(()=>mode==='race'&&time>.28);
    await p.keyboard.down('ArrowUp'); await wait(250);
    if(!i) {
      const ga=await capture('ga');assert(ga.jetPower>.2 && !ga.boost);
      console.log('audio',await audio());assert(await audio()>.0001);
    } else await photo('xe-'+i);
    await p.keyboard.down('Shift');await wait(180);
    if(!i){const nitro=await capture('nitro');assert(nitro.jetMix>.75&&nitro.boost)}
    await p.keyboard.up('Shift');await p.keyboard.up('ArrowUp');
    await p.keyboard.down('ArrowDown');await wait(310);
    if(!i){const braking=await capture('phanh');assert(braking.braking&&braking.jetPower<.05)}
    else await photo('phanh-'+i);
    assert(await p.evaluate(()=>rear.opacity>.9&&spillMaterial.opacity>.5&&
      (cars[selected].rearBrake?.value||cars[selected].tailLamps[0]?.emissiveIntensity)>3));
    await p.keyboard.up('ArrowDown');
    await key('2');await p.waitForFunction(()=>viewIndex===1);await wait(400);
    if(!i)await capture('buong-lai');else await photo('ghe-'+i);
    await key('1');await p.waitForFunction(()=>viewIndex===0);
    await key('p');await wait(420);
    assert(await audio()<.001);
    await p.locator('#homeBtn').click();
    await p.waitForFunction(()=>mode==='menu');
    assert(await p.evaluate(()=>!exhaust.visible && !exhaustLight.intensity));
  }
  await choice(0);await level(5);
  await p.locator('#sound').click();
  await p.locator('#go').click();await wait(450);
  assert(await audio()<.001);
  await p.setViewportSize({width:390,height:844});await wait(460);
  const button=p.locator('[data-k="ArrowRight"]');
  const box=await button.boundingBox();assert(box);
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
  await wait(145);
  const doc=await capture('doc');assert(doc.steering>.2);
  await p.mouse.up();await p.waitForFunction(()=>!keys.has('ArrowRight'));
  await p.setViewportSize({width:844,height:390});await wait(510);
  await p.locator('[data-k="ArrowUp"]').tap();
  await p.waitForFunction(()=>!keys.has('ArrowUp'));
  const ngang=await capture('ngang');
  console.log('pad',doc.sizes,ngang.sizes);
  console.log({consoleErrors,pageErrors,network});
  assert.deepEqual([...consoleErrors,...pageErrors,...network],[]);
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
  try {await check(b)} finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
