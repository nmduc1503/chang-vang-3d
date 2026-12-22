// Mỗi xe đặt trước một khoảng trống rồi mới bật xi nhan. Làn tính bằng mét.
let sideSpeed=0, recoil=0, pitch=0, lastStrike=0, shiftsMade=0;
function resetDrive(){
  sideSpeed=recoil=pitch=lastStrike=shiftsMade=0;
  if (!deck) sparks.visible=false;
}
function flow(o,dt){
  const t=o.userData;
  let cruise=t.cruise;
  for(const other of traffic){
    const v=other.userData;
    if(v===t || !v.ready || v.hit || v.ahead<=t.ahead) continue;
    const gap=v.ahead-t.ahead-(v.length+t.length)*.5;
    if(gap<14) cruise=Math.min(cruise, Math.max(6,v.speed+(gap-8)*.65));
  }
  t.braking=cruise<t.speed-.35;
  t.speed+=THREE.MathUtils.clamp(cruise-t.speed,-dt*6,dt*3);
  t.roll+=dt*t.speed;
  if(t.plan && t.ahead<126 && !t.done){
    const dest=t.lane+t.plan*4.2;
    t.plan=0;
    // Chỉ đổi làn khi còn khoảng trống cả trước và sau.
    const safe=traffic.every(({userData:v})=>v===t || v.done ||
      Math.abs(v.ahead-t.ahead)>32 || (Math.abs(v.lane-dest)>3.9 && Math.abs(v.dest-dest)>3.9 && !v.changing));
    if(safe && Math.abs(dest)<4.3 && t.ahead>100){
      t.from=t.lane; t.dest=dest; t.changing=true; t.timer=0; shiftsMade++;
    }
  }
  t.yaw=0;
  if(t.changing){
    t.timer+=dt;
    const f=THREE.MathUtils.clamp((t.timer-.77)/1.23,0,1);
    t.lane=t.from+(t.dest-t.from)*f*f*(3-2*f);
    t.yaw=-(t.dest-t.from)*.035*f*(1-f)*4;
    if(f===1)t.changing=false;
  }
  if(t.hit){
    t.elapsed+=dt;
    t.yaw=t.push*.09*Math.exp(-4*t.elapsed);
  }
}
function collision(t,reach){
  const dx=player.position.x-t.lane;
  const sign=Math.abs(dx)>.06?Math.sign(dx):(t.lane>0?-1:1);
  lastStrike=THREE.MathUtils.clamp((velocity-t.speed)/43,.25,1);
  t.hit=t.done=true; t.changing=false; t.elapsed=0; t.push=sign;
  // Tách thân xe theo pháp tuyến. Xe bị đâm tiếp tục lăn và chớp đèn khẩn cấp.
  if(t.ahead>reach-1.3)t.ahead=reach+.12;
  recoil=sign*(2.6+lastStrike*3);
  velocity=Math.max(8,Math.min(velocity*.56,t.speed+2));
  nitro=Math.max(0,nitro-18*lastStrike);
  hits++; time+=1; raceEvent(true);
  strikeX=player.position.x-sign*.86;
}
let strikeX=0;
const sparkGeo=new THREE.BufferGeometry();
const sparkPos=new THREE.BufferAttribute(new Float32Array(28*6),3);
sparkGeo.setAttribute('position',sparkPos);
const sparks=new THREE.LineSegments(sparkGeo,new THREE.LineBasicMaterial({
  color:0xffb541,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false
}));
sparks.frustumCulled=false;
sparks.visible=false;
scene.add(sparks);
const indicators=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),18);
const amber=new THREE.Color(0xffab08),stopRed=new THREE.Color(0xff1810);
indicators.setColorAt(0,amber);
indicators.frustumCulled=false;
indicators.count=0;
scene.add(indicators);
const bulbPose=new THREE.Matrix4();
function drivingEffects(active){
  indicators.count=0;
  if(active) for(const o of traffic){
    const t=o.userData;
    const blink=(t.changing || (t.hit && t.elapsed<1.6)) && !(Math.floor((t.hit?t.elapsed:t.timer)*4)%2);
    if(!o.visible || (!blink && !t.braking))continue;
    o.updateMatrix();
    for(let s=-1;s<=1;s+=2){
      const signal=blink && (t.hit || s===Math.sign(t.dest-t.from));
      if(!signal && !t.braking)continue;
      indicators.setColorAt(indicators.count,signal?amber:stopRed);
      bulbPose.makeScale(.28,.11,.055).setPosition(s*t.width*.394,t.length>6?.56:.73,t.length*.5+.075);
      indicators.setMatrixAt(indicators.count++,bulbPose.premultiply(o.matrix));
    }
  }
  if(indicators.count)indicators.instanceMatrix.needsUpdate=indicators.instanceColor.needsUpdate=true;
  sparks.visible=active && impactTime>0 && !tuning.calm;
  if(sparks.visible){
    sparks.material.opacity=impactTime/.36;
    for(let i=0;i<28;i++)for(let j=0;j<2;j++){
      const a=.36-impactTime+j*.022;
      sparkPos.setXYZ(i*2+j,strikeX+Math.cos(i*7)*a*6,
        Math.max(.05,.36+a*(i%8)-12*a*a), -1.5+a*(8+i%9));
    }
    sparkPos.needsUpdate=true;
  }
  const v=active && !tuning.calm ? THREE.MathUtils.smoothstep(velocity,42,65):0;
  if(Math.abs(v-lastEdge)>.025||(!v&&lastEdge)){
    document.body.style.setProperty('--rush',v.toFixed(2));lastEdge=v;
  }
}
let lastEdge=0;
