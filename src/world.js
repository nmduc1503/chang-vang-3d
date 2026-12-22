// Góc lăn bằng quãng đường chia bán kính. Cảnh ven đường được tái sử dụng theo từng đoạn.
const wheels = [];

// Đổi trục quay sang hệ tọa độ cục bộ của từng bánh để hai bên quay cùng chiều.
function rigWheels(model) {
  model.updateMatrixWorld(true);
  for (const suffix of ["FL", "FR", "RL", "RR"]) {
    const hub = model.getObjectByName("Obj_WheelHub_" + suffix);
    const rotor = model.getObjectByName("Obj_DiscRotor_" + suffix);
    const tyre = model.getObjectByName("Obj_Tyre_" + suffix);
    const radius =
      new THREE.Box3().setFromObject(tyre, true).getSize(new THREE.Vector3())
        .y / 2;
    const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(
      hub.getWorldQuaternion(new THREE.Quaternion()).invert(),
    );
    wheels.push({
      hub,
      rotor,
      radius,
      axis,
      front: suffix[0] === "F",
      base: rotor.quaternion.clone(),
      straight: hub.quaternion.clone(),
    });
  }
}
const wheelAxis = new THREE.Vector3(1,0,0);
const spin = new THREE.Quaternion();
function roll(distance, turn) {
  for (const { o, initial } of cars[selected].axles || []) {
    o.quaternion
      .copy(initial)
      .premultiply(
        spin.setFromAxisAngle(wheelAxis, -distance / 0.354),
      );
    if (/^wheel_f/.test(o.name) || o.position.z < -.7)
      o.quaternion.premultiply(spin.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,turn));
  }
  const trafficDistance = deck ? clock * 9 : time * formations[level-1].speed;
  for (const hub of movingHubs)
    if (hub.visible && hub.parent.visible) hub.rotation.x = -(deck ? trafficDistance : hub.parent.userData.roll || 0) / 0.355;
  for (const rim of trafficRims)
    rim.rotation.x = -(deck ? trafficDistance : rim.parent.userData.roll || 0) / rim.userData.radius;
  for (const wheel of wheels) {
    const { hub, rotor, axis, radius, front, straight, base } = wheel;
    if (front)
      hub.quaternion
        .copy(straight)
        .multiply(spin.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, turn));
    rotor.quaternion
      .copy(base)
      .premultiply(spin.setFromAxisAngle(axis, -distance / radius));
  }
}
// Bốn dải ảnh dùng chung một texture. Chỉ thay đổi góc nhìn theo hướng của đường.
const horizonMap = new THREE.TextureLoader().load(
  "data:image/png;base64,@@horizons.png@@",
);
horizonMap.colorSpace = THREE.SRGBColorSpace;
horizonMap.generateMipmaps = false;
horizonMap.minFilter = THREE.LinearFilter;
const skyline = new THREE.Mesh(
  new THREE.SphereGeometry(270, 48, 32),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      atlas: { value: horizonMap },
      row: { value: 0 },
      sun: { value: 1 },
      twilight: { value: 0 },
      tunnelFog: { value: scene.fog.color },
      tunnelDepth: { value: 0 },
      elapsed: { value: 0 },
    },
    vertexShader: `
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      varying vec3 ray;
      uniform sampler2D atlas;
      uniform float row,sun,elapsed,twilight,tunnelDepth;
      uniform vec3 tunnelFog;
      vec3 strip(float band,vec2 p){
        return texture2D(atlas,vec2(p.x,1.-(band+clamp(p.y,.014,.985))*.25)).rgb;
      }
      void main(){
        vec3 d=normalize(ray);
        float x=abs(fract(atan(d.x,-d.z)/6.2831853+.25)*2.-1.);
        float y=(row==1.?.63:.878)-asin(d.y)*1.28;
        float cloudMask=1.-smoothstep(.14,.48,y);
        float drift=.045*sin(elapsed*.11)*cloudMask;
        vec3 day=strip(row,vec2(clamp(x+drift,.003,.997),y));
        vec3 night=row==2.?strip(3.,vec2(clamp(x+drift,.003,.997),y-.08)):day*vec3(.043,.083,.2);
        vec3 sky=mix(night,day,sun);
        float glow=exp(-abs(d.y-.065)*6.)*(.6+.4*max(0.,d.x));
        // Chân trời ấm, vùng mây phía trên giữ sắc lam tím của ảnh gốc.
        float haze=1.-smoothstep(.02,.34,abs(d.y-.045));
        vec3 dusk=mix(sky*vec3(.75,.72,1.09),sky*vec3(1.26,.79,.75),haze);
        dusk+=vec3(.44,.115,.033)*glow;
        if(row==0.){
          vec3 sunDir=normalize(vec3(.49,.123,-1.));
          float angle=distance(d,sunDir);
          float disk=1.-smoothstep(.031,.035,angle);
          float cloud=smoothstep(.07,.4,dot(day,vec3(.32,.57,.11)));
          dusk+=vec3(1.,.47,.14)*(.82*exp(-angle*7.)+.52*exp(-angle*28.));
          dusk=mix(dusk,vec3(1.,.93,.65),disk*(.55+.45*cloud));
        }
        sky=mix(sky,dusk,twilight);
        gl_FragColor=vec4(mix(sky,tunnelFog,tunnelDepth),1.);
        #include <colorspace_fragment>
      }`,
  }),
);
scene.add(skyline);
const facade = document.createElement("canvas");
facade.width = 256;
facade.height = 512;
const pen = facade.getContext("2d");
const map = new THREE.CanvasTexture(facade);
map.colorSpace = THREE.SRGBColorSpace;
map.anisotropy = 4;
// Hai bản đồ riêng cho phản xạ kính ban ngày và ánh đèn phòng về đêm.
const glowAtlas = document.createElement("canvas");
glowAtlas.width = 256;
glowAtlas.height = 512;
const rooms = glowAtlas.getContext("2d");
for (let y = 0; y < 512; y += 32)
  for (let x = 0; x < 256; x += 32) {
    const tint = rand(),
      lit = rand() < 0.25;
    const glass = pen.createLinearGradient(x, y, x + 6, y + 32);
    glass.addColorStop(0, tint > 0.5 ? "#87a6ba" : "#69899e");
    glass.addColorStop(0.84, tint > 0.5 ? "#304958" : "#243b4a");
    glass.addColorStop(0.86, "#172933");
    glass.addColorStop(1, "#3f4d57");
    pen.fillStyle = glass;
    pen.fillRect(x, y, 32, 32);
    for (const u of [0, 16]) {
      pen.fillStyle = "#b7c7ce";
      pen.fillRect(x + u, y, 1, 26);
      pen.fillStyle = "#1a2837";
      pen.fillRect(x + u + 1, y, 1, 26);
    }
    if (lit) {
      rooms.fillStyle = tint > 0.42 ? "#ffd495" : "#bde3ff";
      rooms.globalAlpha = 0.26 + rand() * 0.68;
      rooms.fillRect(x + 2, y + 2, 14, 22);
      rooms.fillRect(x + 18, y + 2, 14, 22);
      rooms.fillStyle = "#372f32";
      rooms.fillRect(x + 3, y + 16, 9, 8);
      rooms.fillRect(x + 20, y + 11, 3, 13);
    }
  }
const officeLight = new THREE.CanvasTexture(glowAtlas);
officeLight.colorSpace = THREE.SRGBColorSpace;
const towerMat = new THREE.MeshStandardMaterial({
  map,
  roughness: 0.34,
  metalness: 0.23,
  emissive: 0xffffff,
  emissiveMap: officeLight,
});
const batch = {};
function pool(key, geometry, material, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.frustumCulled = false;
  scene.add(mesh);
  batch[key] = mesh;
}
pool(
  "shop",
  cube,
  new THREE.MeshStandardMaterial({ roughness: 0.29, metalness: 0.54 }),
  300,
);
pool("tower", cube, towerMat, 120);
pool(
  "structure",
  cube,
  new THREE.MeshStandardMaterial({ roughness: 0.76 }),
  1400,
);
pool("light", cube, new THREE.MeshBasicMaterial(), 650);
// Đá sườn đèo và lớp bê tông có bề mặt nhám bắt ánh sáng.
// Cùng một nguồn ảnh, tọa độ UV riêng cho vách đá.
const aggregate = pavement.clone();
aggregate.version=0;
aggregate.repeat.set(2, 2);
pool(
  "rock",
  new THREE.DodecahedronGeometry(1, 0),
  new THREE.MeshStandardMaterial({
    map: aggregate,
    roughness: 1,
    flatShading: true,
  }),
  240,
);
pool(
  "concrete",
  cube,
  new THREE.MeshStandardMaterial({ map: aggregate, roughness: 0.88 }),
  240,
);
pool(
  "conduit",
  cube,
  new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.45 }),
  550,
);
// Mặt đứng dùng từng phần của cùng một dãy nhà. Mặt đường cong vẫn có chiều sâu thật.
function sceneryTexture(url) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
const avenue = sceneryTexture("data:image/png;base64,@@avenue.png@@");
const greenery = sceneryTexture("data:image/png;base64,@@tree.png@@");
const shops = [];
for (let i = 0; i < 4; i++) {
  const geo = new THREE.PlaneGeometry(1, 1),
    uv = geo.attributes.uv;
  for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) * 0.25);
  const mat = new THREE.MeshStandardMaterial({
    map: avenue,
    emissiveMap: avenue,
    emissive: 0xffffff,
    roughness: 0.79,
  });
  shops.push(mat);
  pool("front" + i, geo, mat, 100);
}
pool(
  "tree",
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshStandardMaterial({
    map: greenery,
    alphaTest: 0.44,
    side: THREE.DoubleSide,
    roughness: 1,
  }),
  1800,
);
function roadsideTree(x, z, h, r) {
  put("tree", x, h * 0.5 - 0.16, z, h * 0.93, h, 1, r>.58?0xffedb2:0xd0e7cc, r * 0.55 - 0.25);
  put("tree", x, h * 0.5 - 0.16, z, h * 0.93, h, 1, 0xe0e4da, r * 0.55 + 1.32);
}
// Các lớp đảo đá có tọa độ thế giới riêng để tạo thị sai.
const reef = new THREE.SphereGeometry(1,23,14);
const rockPos=reef.attributes.position;
for(let i=0;i<rockPos.count;i++){
  const x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i);
  const warp=.12*Math.sin(11*x+z*3)+.07*Math.sin(19*z+x*7)+.05*Math.sin(30*x-13*z);
  rockPos.setXYZ(i,x*(1+warp*.34),y+warp,z*(1+warp*.55));
}
reef.computeVertexNormals();
pool("reef",reef,new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),48);
pool("cable", cube, new THREE.MeshStandardMaterial({ color: 0xa33825 }), 300);
const upAxis = new THREE.Vector3(0, 1, 0),
  cableDir = new THREE.Vector3();
// Sóng nhỏ, ánh phản chiếu chuyển động theo thời gian và quãng đường.
const bay = new THREE.Mesh(
  new THREE.PlaneGeometry(460, 650, 1, 1),
  new THREE.ShaderMaterial({
    uniforms: { phase: { value: 0 }, day: { value: 1 }, offset: { value: 0 }, dusk: { value: 0 }, bearing: { value: 0 } },
    vertexShader: `varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp;uniform float phase,day,offset,dusk,bearing;
 void main(){
   vec2 p=vec2(wp.x,wp.z-offset);
   float dist=length(wp.xz);
   float ripple=sin(p.y*3.3+phase*1.6+sin(p.x*1.1+p.y*.4)*2.)*.32+
      sin(p.y*5.2+sin(p.x*.8+phase*1.2)*3.)*.23+sin(p.x*.45-p.y*.95+phase)*.21;
   float foam=pow(max(0.,ripple),4.)*(1.-smoothstep(20.,95.,dist));
   vec3 water=mix(vec3(.009,.108,.16),vec3(.08,.34,.47),smoothstep(8.,120.,dist));
   water+=vec3(.055,.12,.17)*ripple*(1.-smoothstep(32.,126.,dist));
   vec3 ray=normalize(wp-cameraPosition);
   vec2 heading=vec2(sin(bearing),-cos(bearing));
   float spec=max(dot(normalize(ray.xz),heading),0.);
   float band=sin(p.y*5.4+sin(p.x*2.)+phase*1.7);
   float flicker=clamp(.38+ripple*1.7+band*.29,.08,1.);
   water=mix(water,vec3(.075,.069,.157)+vec3(.105,.07,.08)*ripple,dusk*.74);
   water=(water+foam*vec3(.56,.7,.75))*(.09+.91*day);
   water+=dusk*vec3(.84,.265,.089)*(.19*pow(spec,8.)+flicker*pow(spec,46.));
   gl_FragColor=vec4(water,1.);
 #include <colorspace_fragment>
 }`,
  }),
);
bay.rotation.x = -Math.PI / 2;
scene.add(bay);
batch.tree.castShadow = true;
batch.cable.castShadow = true;
batch.structure.receiveShadow = true;
const temp = new THREE.Object3D(),
  tint = new THREE.Color();
function put(type, x, y, z, w, h, d, color, yaw = 0, lean = 0) {
  const mesh = batch[type];
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  temp.rotation.set(0, yaw, lean);
  temp.updateMatrix();
  mesh.setMatrixAt(mesh.count, temp.matrix);
  mesh.setColorAt(mesh.count++, tint.set(color));
}
const noise = (n) => Math.abs(Math.sin(n * 487.234 + 13.54) * 3847.5) % 1;

// Mỗi tuyến có một cảnh quan chính, xen kẽ những đoạn nối.
const itineraries = [
  [2, 2, 2, 0, 0, 2, 2, 2],
  [0, 0, 0, 4, 0, 0, 2, 2, 0, 0],
  [1, 1, 1, 3, 1, 1, 2, 2, 1, 3, 1, 1],
  [4, 4, 4, 4, 2, 4, 4, 0, 0, 3, 4, 2, 4, 4],
  [3, 3, 4, 3, 3, 2, 3, 1, 1, 3, 4, 4, 3, 3, 3, 2],
];
const demoRoute = [0, 1, 2, 3, 4, 2, 1, 0];
function route() {
  return deck ? demoRoute : itineraries[level - 1];
}
function zone(m) {
  if (!deck && level === 5 && m >= finishLine()) return 2;
  const n = route().length;
  return route()[((Math.floor(m / 250) % n) + n) % n];
}
function tunnelFactor() {
  const within = dist % 250;
  return zone(dist) === 3
    ? Math.min(
        1,
        zone(dist - within - 1) === 3 ? 1 : within / 22,
        zone(dist - within + 250) === 3 ? 1 : (250 - within) / 22,
      )
    : 0;
}
function travel() {
  for (const mesh of Object.values(batch)) mesh.count = 0;
  const section = zone(dist);
  roadside();
  raceScenery();
  const bridge = route()
    .map((r, i) => (r === 2 ? i * 250 + 125 : null))
    .filter((c) => c !== null && Math.abs(c - dist) < 320)
    .sort((a, b) => Math.abs(a - dist) - Math.abs(b - dist))[0];
  bay.visible = bridge !== undefined;
  if (bay.visible) {
    bay.position.set(0, -0.085, dist - bridge);
    bay.material.uniforms.phase.value = motionTime;
    bay.material.uniforms.offset.value = dist;
  }

  if (section===2 || section===1){
    for(let k=Math.floor(dist/32)-2;k<=Math.floor(dist/32)+5;k++){
      const d=k*32-dist;
      for(let side=-1;side<=1;side+=2){
        const a=noise(k*5+side), b=noise(k*13-side);
        const x=center(d)+side*(72+27*a);
        put("reef",x,-6,-d,18+12*b,13+14*a,17+7*a,
          section===2 ? 0x685d67:0x42594e, a*2);
        put("reef",x-side*8,-4,-d+13,13,10+b*8,12,0x514755,b*3);
      }
    }
  }
  skyline.material.uniforms.row.value = deck
    ? section === 2
      ? 0
      : section === 1
        ? 1
        : 2
    : [2, 1, 0, 2, 2][section];
  skyline.position.copy(cam.position);
  skyline.rotation.y =
    Math.atan(curve(dist + 1) - curve(dist)) + 0.11 * Math.sin(dist / 370);
  bay.material.uniforms.bearing.value = .456 - skyline.rotation.y;
  for (
    let n = Math.floor(dist / 10) - 8;
    n <= Math.floor(dist / 10) + 18;
    n++
  ) {
    const at = n * 10,
      d = at - dist,
      x = center(d),
      z = -d,
      region = zone(at);
    const yaw = -Math.atan(center(d + 1) - x);
    for (const side of [-1, 1]) {
      const r = noise(n + side * 71);
      if (region === 0) {
        const h = 17.4 + Math.floor(r * 4) * 1.3;
        const offset = 12.35;
        const index = ((n+Math.floor(n/3)*side+Math.floor(r*3))%4+4)%4;
        // Mái hiên, ban công nhô khỏi mặt tiền và lan can thép.
        if (r>.18) {
          const paint=[0x8b4140,0x246562,0xc59661,0x454757][index];
          put("structure",x+side*11.54,3.62,z,1.65,.18,7.7,paint,yaw);
          put("light",x+side*10.81,3.5,z,.06,.05,7.4,0xffd3a1,yaw);
        }
        if (r>.42 && d<95){
          for(let floor=0;floor<(r>.7?3:2);floor++){
            const y=6.55+floor*3.38;
            put("structure",x+side*11.8,y,z,1.24,.17,5.75,0xb0a291,yaw);
            put("structure",x+side*11.24,y+.84,z,.05,.06,5.63,0x342f38,yaw);
            for(let j=-3;j<=3;j++){
              const dz=j*.91;
              put("structure",x+side*11.24+Math.sin(yaw)*dz,y+.44,z+Math.cos(yaw)*dz,.046,.83,.046,0x3b3842,yaw);
            }
          }
        }
        const width = 10.15 * Math.sqrt(1 + (center(d + 1) - x) ** 2);
        put(
          "front" + index,
          x + side * offset,
          h * 0.5,
          z,
          width,
          h,
          1,
          r>.65?0xffe6cf:r>.3?0xd7e4ff:0xffffff,
          yaw - (side * Math.PI) / 2,
        );
        put(
          "structure",
          x + side * (offset + 5.8),
          h * 0.5,
          z,
          9.5,
          h,
          width,
          0xb8a18a,
          yaw,
        );
        put(
          "structure",
          x + side * (offset + 4.8),
          h,
          z,
          10.2,
          0.36,
          width,
          0xe4d3b5,
          yaw,
        );
        if (n % 2 === 0) roadsideTree(x + side * 10.45, z, 6.2 + r * 3, r);
        if (n % 3 === 0)
          put(
            "tower",
            x + side * 38,
            17,
            z,
            15,
            38 + r * 20,
            18,
            0xc5d2dc,
            yaw,
          );
        if (n % 2 !== 0) {
          put(
            "structure",
            x + side * 11.45,
            3.53,
            z,
            1.98,
            0.18,
            6.2,
            index % 2 ? 0x803123 : 0x254943,
            yaw,
          );
          put(
            "light",
            x + side * 10.55,
            3.41,
            z,
            0.08,
            0.045,
            6,
            0xffda97,
            yaw,
          );
        }
      } else if (region === 4) {
        if (side === 1 && n % 17 < 8) {
          roadsideTree(x + side * 12, z, 4 + r * 2, r);
          put(
            "structure",
            x + side * 15,
            0.65,
            z,
            0.45,
            1.3,
            11,
            0x5b6671,
            yaw,
          );
          put("light", x + side * 14.8, 1.29, z, 0.09, 0.07, 11, 0xffcb75, yaw);
          continue;
        }
        if (n % 2 === 0) {
          roadsideTree(x + side * 9.98, z, 5.6 + r * 2, r);
          put(
            "structure",
            x + side * 9.98,
            0.26,
            z,
            1.64,
            0.52,
            1.65,
            0x838b88,
            yaw,
          );
        }
        const h = 29 + Math.floor(r * 8) * 3.3;
        // Mặt tiền, mái đón và cột theo cùng một tiếp tuyến với vỉa hè.
        const facadePart = (key, offset, y, dz, w, height, depth, color) =>
          put(
            key,
            x + side * offset + Math.sin(yaw) * dz,
            y,
            z + Math.cos(yaw) * dz,
            w,
            height,
            depth,
            color,
            yaw,
          );
        facadePart("structure", 16, 1.85, 0, 6, 3.7, 9.95, 0x172c38);
        facadePart("structure", 14.6, 3.82, 0, 5.9, 0.26, 9.96, 0x68777b);
        facadePart(
          "light",
          11.66,
          3.69,
          0,
          0.065,
          0.063,
          9.74,
          r > 0.35 ? 0xffd499 : 0x9bdeff,
        );
        for (const dz of [-4.84, -2.42, 0, 2.42, 4.84]) {
          facadePart("structure", 12.83, 1.9, dz, 0.34, 3.8, 0.16, 0xa8b1af);
          if (dz < 4.8) {
            facadePart(
              "shop",
              12.94,
              1.61,
              dz + 1.21,
              0.08,
              2.79,
              2.28,
              r < 0.32 ? 0x825848 : r < 0.68 ? 0x375064 : 0x577477,
            );
            facadePart(
              "light",
              12.87,
              3.04,
              dz + 1.2,
              0.035,
              0.07,
              2.22,
              r < 0.32 ? 0xffbc84 : 0xdedbcb,
            );
            facadePart(
              "structure",
              12.87,
              2.51,
              dz + 1.2,
              0.055,
              0.055,
              2.34,
              0x1a2329,
            );
            facadePart(
              "structure",
              12.87,
              1.31,
              dz + 1.2,
              0.055,
              2.47,
              0.055,
              0x26303a,
            );
          }
        }
        for (const dz of [-4.7, 4.7])
          facadePart("structure", 14.98, h / 2, dz, 0.34, h, 0.22, 0x64737c);
        if (r > 0.53) {
          facadePart(
            "structure",
            12.12,
            3.19,
            0,
            1.52,
            0.19,
            6.7,
            r > 0.77 ? 0x963f2e : 0x1f4346,
          );
          facadePart("light", 11.39, 3.06, 0, 0.05, 0.05, 6.68, 0xffc698);
        }
        if (n % 3 === 0)
          facadePart("structure", 20, h + 1, 0, 6, 2, 5, 0x5c6269);
        put(
          "tower",
          x + side * 21,
          h / 2,
          z,
          12,
          h,
          9.86,
          r > 0.5 ? 0xffe2c3 : 0xa6bcd7,
          yaw,
        );
        put("structure", x + side * 21, h, z, 12.2, 0.45, 10, 0x343c49, yaw);
        put(
          "tower",
          x + side * (43 + 16 * r),
          23,
          z,
          15,
          46 + 16 * r,
          15,
          0x9babc1,
        );
      } else if (region === 1) {
        if (n % 4 === 0) {
          const signX = x + side * 8.7;
          put("structure", signX, 1.2, z, 0.09, 2.4, 0.09, 0x959590);
          put(
            "beacon",
            signX,
            2.21,
            z,
            0.92,
            0.92,
            0.085,
            0xffc327,
            yaw,
            0.785,
          );
          for (const dir of [-1, 1])
            put(
              "structure",
              signX,
              2.21 + 0.146 * dir,
              z + 0.06,
              0.45,
              0.11,
              0.07,
              0x111621,
              yaw,
              0.69 * side * dir,
            );
        }
        const valley = side === 1 && (n + 210) % 14 < 10;
        const bank = valley ? 1.2 : 4 + 6 * r;
        for (let k = 0; k < 3; k++) {
          const height = bank * (0.55 + 0.65 * noise(n * 3 + k));
          const dz = k * 3.4 - 3;
          put(
            "rock",
            center(d - dz) + side * (valley ? 16 : 19),
            -0.7,
            z + dz,
            6.8,
            height,
            6.8,
            0xb2ad97,
            yaw,
            r * 0.29,
          );
          roadsideTree(
            center(d - dz) + side * (10.8 + r * 2),
            z + dz,
            1.35 + noise(n + k) * 1.9,
            r,
          );
        }
        if (valley) {
          if (n % 3 === 0) roadsideTree(x + side * 13, z, 4.6 + r * 3, r);
          for (let k = 0; k < 4; k++)
            roadsideTree(
              x + side * (17 + k * 6),
              z + r * 5,
              4 + r * 3,
              noise(n + k),
            );
          continue;
        }
        roadsideTree(x + side * (24 + r * 5), z, 14 + r * 8, r);
        roadsideTree(x + side * (29 + r * 5), z + 4, 17 + r * 7, 1 - r);
        roadsideTree(x + side * 10.6, z + 2, 2.6 + r * 2, r);
        for (let k = 0; k < 3; k++) {
          const px = x + side * (10.6 + noise(n * 5 + k) * 6),
            pz = z + k * 3.2,
            H = 5 + noise(n + k * 13) * 8;
          roadsideTree(px, pz, H, r);
          roadsideTree(px + side * 5, pz - 1.4, H * 1.37, 1 - r);
        }
      } else if (region === 2) {
        put("structure", x + side * 8.1, 1, z, 0.27, 2, 0.28, 0x24303d);
        if (n % 5 === 0) {
          put("structure", x + side * 9, 9, z, 1.25, 20, 1.4, 0xb23b26);
          for (const h of [1.6, 5.9, 12.7, 16.4, 18.8])
            put("structure", x + side * 9, h, z, 1.43, 0.21, 1.57, 0x75251b);
          put(
            "structure",
            x + side * 9,
            9,
            z + 0.71,
            0.66,
            15,
            0.042,
            0x93291c,
          );
          put(
            "light",
            x + side * 8.51,
            9,
            z + 0.735,
            0.044,
            14.5,
            0.055,
            0xffb879,
          );
          put(
            "structure",
            x + side * 7.26,
            15.59,
            z,
            0.67,
            4,
            0.88,
            0x9e3425,
            yaw,
            -side * 0.84,
          );
          put("structure", x + side * 4.5, 17, z, 9.15, 1.1, 1.3, 0xc94831);
          put("light", x + side * 9, 19.2, z, 0.5, 0.5, 0.5, 0xff5540);
        }
        // Cáp treo theo đường cong võng giữa hai trụ liên tiếp.
        const cableHeight = (a) =>
          4.2 + 13.6 * (((((a % 50) + 50) % 50) - 25) / 25) ** 2;
        for (let i = 0; i < 5; i++) {
          const u = d + i * 2,
            h0 = cableHeight(at + i * 2),
            h1 = cableHeight(at + i * 2 + 2);
          const dx = center(u + 2) - center(u),
            dy = h1 - h0;
          const cable = batch.cable;
          temp.position.set(
            center(u) + side * 8.6 + dx / 2,
            (h0 + h1) / 2,
            -u - 1,
          );
          temp.quaternion.setFromUnitVectors(
            upAxis,
            cableDir.set(dx, dy, -2).normalize(),
          );
          temp.scale.set(0.135, Math.hypot(2, dx, dy) + 0.08, 0.135);
          temp.updateMatrix();
          cable.setMatrixAt(cable.count++, temp.matrix);
          if (i % 2 === 0)
            put(
              "structure",
              center(u) + side * 8.6,
              (h0 + 1) / 2,
              -u,
              0.055,
              h0 - 1,
              0.055,
              0x913526,
            );
        }
        put(
          "structure",
          x + side * 8.5,
          1.05,
          z,
          0.16,
          0.16,
          11,
          0xa44231,
          yaw,
        );
      } else {
        // Mạch ghép bê tông, máng cáp và đèn âm trần.
        const wall = (type, offset, h, w, height, depth, color) =>
          put(type, x + side * offset, h, z, w, height, depth, color, yaw);
        if (n % 3 === 0) {
          wall("structure", 8.52, 3.54, 0.24, 7.22, 0.44, 0x3b4449);
          wall("structure", 4.3, 7.29, 8.72, 0.26, 0.48, 0x343e49);
          wall("light", 7.99, 5.43, 0.12, 2.5, 0.29, 0x7bbcff);
        }
        wall("concrete", 10, 3.8, 2, 9, 11.5, 0xb5b6b8);
        wall("concrete", 5, 8.25, 11, 1, 11.6, 0x555563);
        wall("concrete", 8.74, 6.93, 2.45, 1.8, 11.5, 0x787982);
        wall("structure", 8.92, 2.3, 0.21, 4.9, 0.13, 0x292933);
        wall("structure", 8.8, 1.8, 0.18, 0.39, 11.2, 0xae4526);
        wall("light", 8.67, 1.98, 0.09, 0.035, 11.1, 0xffb369);
        for (const h of [4.4, 4.58, 4.76])
          wall("conduit", 8.8, h, 0.18, 0.11, 11.4, 0x313342);
        wall("conduit", 8.69, 4.6, 0.23, 0.84, 0.12, 0x9c9ca3);
        wall("conduit", 4.35, 7.64, 0.64, 0.24, 11.2, 0x292b34);
        wall("light", 4.35, 7.48, 0.36, 0.07, 6.8, 0xffedc5);
        wall("light", 8.66, 3.7, 0.12, 0.16, 3.5, 0xfbf0dd);
        if (n % 4 === 0) {
          wall("structure", 8.62, 2.29, 0.28, 2.74, 1.44, 0x353a43);
          wall("light", 8.43, 3.82, 0.13, 0.36, 1.36, 0x42db9e);
          wall("structure", 8.43, 1.72, 0.16, 1.25, 0.65, 0xcd3421);
        }
      }
    }
  }
  for (const mesh of Object.values(batch)) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  const tunnel = tunnelFactor();
  // Không để lộ chân trời sau giới hạn dựng hình 180 m trong hầm dài.
  const exit = 250 - dist % 250;
  skyline.material.uniforms.tunnelDepth.value = zone(dist) === 3
    ? (zone(dist + exit + 1) === 3 ? 1 : THREE.MathUtils.smoothstep(exit, 82, 170))
    : 0;
  scene.fog.color.set(0xbdced9).lerp(tint.set(0x353454), tunnel);
  scene.fog.far = 170 - 65 * tunnel;
  mats
    .get("#47444b")
    .color.set(section === 2 ? 0x426681 : section === 1 ? 0x354a30 : 0x47444b);
  const bend = Math.atan(center(9) / 9);
  roll(
    dist,
    mode === "race" || mode === "paused"
      ? -steering * 0.15 - bend
      : -bend - (page === 4 ? 0.11 * Math.cos(clock * 2) : 0),
  );
}
