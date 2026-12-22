// Phòng trưng bày có camera riêng. Xe đang chọn được chuyển sang đường đua khi xuất phát.
const studio = new THREE.Scene(),
  viewer = new THREE.PerspectiveCamera(35, 1, 0.05, 80);
const cars = [
  { make: "Lamborghini", name: "Aventador", color: "#ff611c", engine: "V12" },
  {
    make: "Bugatti",
    name: "Bolide",
    asset: "bolideData",
    reverse: true,
    length: 4.84,
    color: "#1264f3",
    engine: "W16",
  },
  { make: "Ferrari", name: "458 Spider", color: "#ec1022", engine: "V8" },
];

let selected = 0,
  azimuth = -0.87,
  tilt = 0.105,
  zoom = 1,
  drag = null,
  flashAt = -2,
  loadingCar = false;
const showroom = document.createElement("section");
showroom.id = "garage";
showroom.innerHTML =
  '<div id="spec"><small id="make"></small><h2 id="modelName"></h2><div id="choices"></div><div id="swatches"></div></div><div id="orbit"><button id="fit">Tay đua</button><button id="angle">Xoay 360°</button><button id="rev">Thử ga</button><button id="flash">Nháy đèn · F</button></div><span id="dragHint">Kéo để xoay 360° &nbsp; / &nbsp; Cuộn để thu phóng</span>';
document.body.append(showroom);
// Nền chụp cố định, xe xoay quanh tâm. Dải đèn phản chiếu theo góc quan sát.
const pit = deck
  ? null
  : new THREE.TextureLoader().load("data:image/png;base64,@@pit.png@@", () =>
      pit.userData.compose?.(),
    );
if (pit) {
  pit.colorSpace = THREE.SRGBColorSpace;
  const pitBackdrop = new THREE.Scene();
  // Tô sáng theo tọa độ ảnh gốc để cửa xưởng luôn khớp khi xoay và đổi tỉ lệ.
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: {
        photo: { value: pit },
        crop: { value: pit.repeat },
        shift: { value: pit.offset },
        night: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `uniform sampler2D photo;
    uniform vec2 crop,shift;
    uniform float night;
    varying vec2 coord;
    void main(){
      vec2 p=coord*crop+shift;
      vec3 c=texture2D(photo,p).rgb;
      float yard=smoothstep(.531,.54,p.x)*smoothstep(.43,.5,p.y)*(1.-smoothstep(.692,.71,p.y-.34*(p.x-.535)));
      float lamp=smoothstep(.38,.88,max(c.r,c.g))*(1.-yard);
      vec3 dim=c*mix(vec3(.25,.35,.56),vec3(.009,.032,.098),yard);
      dim+=vec3(.003,.006,.017)*yard;
      dim=mix(dim,c*vec3(.78,.91,1.12),lamp);
      gl_FragColor=vec4(mix(c,dim,night),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  backdrop.frustumCulled = false;
  pitBackdrop.add(backdrop);
  pit.userData.night = backdrop.material.uniforms.night;
  studio.userData.backdrop = pitBackdrop;
  const map = document.createElement("canvas");
  map.width = 2048;
  map.height = 1024;
  const ctx = map.getContext("2d");
  ctx.fillStyle = "#333439";
  ctx.fillRect(0, 0, 2048, 1024);
  ctx.fillStyle = "#777478";
  ctx.fillRect(0, 535, 2048, 489);
  ctx.fillStyle = "#c1d1e5";
  ctx.fillRect(1020, 325, 490, 180);
  ctx.fillStyle = "#fafafa";
  for (let x = 0; x < 2048; x += 256) {
    for (let y = 145; y < 410; y += 102) {
      ctx.fillRect(x, y, 206, 14);
      ctx.fillRect(x, y + 19, 206, 9);
    }
  }
  const reflection = new THREE.CanvasTexture(map);
  // Dùng chính ánh sáng cửa xưởng và tường pit để tạo phản chiếu trên sơn.
  const compose = () => {
    if (!pit.image) return;
    ctx.globalAlpha = 0.84;
    ctx.drawImage(pit.image, 0, 0, 1024, 660);
    ctx.save();
    ctx.translate(2048, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(pit.image, 0, 0, 1024, 660);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    for (const x of [24, 370, 780, 1220, 1620]) {
      ctx.fillRect(x, 245, 296, 18);
      ctx.fillRect(x, 279, 296, 7);
    }
    reflection.needsUpdate = true;
  };
  if (pit.image) compose();
  else pit.userData.compose = compose;

  reflection.mapping = THREE.EquirectangularReflectionMapping;
  reflection.colorSpace = THREE.SRGBColorSpace;
  studio.environment = reflection;
}
studio.add(new THREE.HemisphereLight(0xfff9f3, 0x9ba0aa, 1.05));
for (const [x, y, z, c, p] of [
  [4, 6, -4, 0xfff4e2, 2.1],
  [-5, 3, 1, 0xcadfff, 2.4],
  [0, 4, 6, 0xffffff, 1.25],
]) {
  const lamp = new THREE.DirectionalLight(c, p);
  lamp.position.set(x, y, z);
  studio.add(lamp);
}
const studioBeam = new THREE.PointLight(0xbfeaff, 0, 5);
studioBeam.position.set(0, 0.64, -2.65);
studio.add(studioBeam);
const shadowMat = new THREE.MeshBasicMaterial({
  map: bloom,
  color: 0x000000,
  transparent: true,
  opacity: 0.98,
  depthWrite: false,
});
for (const z of [-1.35, 0, 1.35]) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 5.2), shadowMat);
  o.rotation.x = -Math.PI / 2;
  o.position.set(0, 0.006, z);
  studio.add(o);
}
// Bóng tiếp xúc nhỏ dưới lốp, tách khỏi bóng gầm xe.
const footprints = [];
for (const x of [-0.86, 0.86]) {
  for (const z of [-1.39, 1.39]) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.54), shadowMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.041, z);
    footprints.push(patch);
    studio.add(patch);
  }
}
function colorCar() {
  const c = cars[selected];
  for (const material of c.materials || []) material.color.set(c.color);
  for (const button of by("swatches").children)
    button.classList.toggle("current", button.dataset.hex === c.color);
}
function menuText() {
  const c = cars[selected];
  for (const [i, patch] of footprints.entries()) {
    const center = c.contacts?.[i] || c.axles?.[i]?.o.position;
    if (center && c.name !== "458 Spider")
      patch.position.set(center.x, 0.012, center.z);
    else patch.position.set(i < 2 ? -0.86 : 0.86, 0.012, i % 2 ? 1.39 : -1.39);
  }
  by("make").textContent = c.make + "   /   " + c.engine;
  by("modelName").textContent = c.name;
  for (const [i, button] of [...by("choices").children].entries())
    button.classList.toggle("current", i === selected);
  colorCar();
}
function installBase(model) {
  const base = cars[0];
  base.object = model;
  const bottom = new THREE.Box3();
  for (const id of ["FL", "FR", "RL", "RR"]) {
    const tire = model.getObjectByName("Obj_Tyre_" + id);
    bottom.expandByObject(tire, true);
  }
  model.position.y += 0.01 - bottom.min.y;
  model.updateMatrixWorld(true);
  base.contacts = ["FL", "FR", "RL", "RR"].map((id) =>
    new THREE.Box3()
      .setFromObject(model.getObjectByName("Obj_Tyre_" + id), true)
      .getCenter(new THREE.Vector3()),
  );
  populate("aventador", model);
  base.materials = paints;
  base.parts = [...player.children];
  player.visible = true;
  menuText();
  if (!deck) for (const o of base.parts) studio.add(o);
  finishCar(base, 0);
  initDrivers();
}
function centerModel(model, length) {
  const bounds = () => new THREE.Box3().setFromObject(model);
  const size = bounds().getSize(new THREE.Vector3());
  if (size.x > size.z) model.rotation.y += Math.PI / 2;
  model.scale.multiplyScalar(length / bounds().getSize(new THREE.Vector3()).z);
  const b = bounds(),
    c = b.getCenter(new THREE.Vector3());
  model.position.set(-c.x, 0.018 - b.min.y, -c.z);
  model.updateMatrixWorld(true);
}
// Mỗi mẫu chỉ giải mã một lần. Khi bấm liên tiếp, lựa chọn cuối luôn thắng.
let pickToken = 0;
function prepareCar(index) {
  const c = cars[index];
  if (c.parts) return Promise.resolve();
  return (c.preparing ??= (async () => {
    const model = c.asset
      ? (await loadCarModel(c.asset)).scene
      : (await ferrariSource).scene.clone(true);
    if (c.reverse) model.rotation.y = Math.PI;
    centerModel(model, c.length || 4.57);
    c.materials = new Set();
    c.parts = [model];
    c.object = model;
    c.axles = [];
    model.traverse((o) => {
      if (/^wheel_(rr|rl|fl|fr)$/.test(o.name))
        c.axles.push({ o, initial: o.quaternion.clone() });
      if (!o.isMesh) return;
      o.castShadow = true;
      if (o.name === "body" || /Body_Color|2024Paint/i.test(o.material.name)) {
        o.material = new THREE.MeshPhysicalMaterial({
          color: c.color,
          metalness: 0.65,
          roughness: 0.235,
          clearcoat: 1,
          clearcoatRoughness: 0.115,
        });
        c.materials.add(o.material);
      }
      if (/Glass_Gray|2024Window/.test(o.material.name)) {
        o.material.transparent = true;
        o.material.opacity = 0.24;
        o.material.depthWrite = false;
      }
    });
    if (c.asset === "bolideData") {
      // Tâm gốc của mesh nằm ngoài bánh. Đặt trục ở tâm hình học sau khi căn xe.
      model.updateMatrixWorld(true);
      const rims = [];
      model.traverse((o) => {
        if (o.isMesh && /2024_Wheel/.test(o.material.name)) rims.push(o);
      });
      for (const rim of rims) {
        // Giữ chi tiết vân lốp nhưng khử màu xanh có sẵn trên bản đồ mâm.
        rim.material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `
              #include <map_fragment>
              float gray = dot(diffuseColor.rgb, vec3(0.30,0.45,0.25));
              diffuseColor.rgb = mix(diffuseColor.rgb,vec3(gray),0.94);
            `,
          );
        };
        rim.material.transparent = false;
        rim.material.depthWrite = true;
        rim.material.side = THREE.FrontSide;
        rim.material.color.set(0x96999e);
        rim.material.metalness = 0.38;
        rim.material.roughness = 0.43;
        const hub = new THREE.Group();
        new THREE.Box3().setFromObject(rim, true).getCenter(hub.position);
        hub.attach(rim);
        c.parts.push(hub);
        c.axles.push({ o: hub, initial: hub.quaternion.clone() });
      }
    }
    for (const side of [-1, 1]) {
      const lamps = new THREE.Group();
      flare(lamps, white, side * 0.815, 0.62, -1.92, 0.87, 0.44);
      if (index === 1) {
        // Quầng sáng bám dải đèn chéo trên đuôi Bolide.
        const strip = rear.clone();
        strip.rotation = side * .35;
        c.strips ??= [];
        c.strips.push(strip);
        flare(lamps, strip, side * .46, .806, 2.145, 1.32, .29);
      } else flare(lamps, rear, side * .75, .90, 2.18, 1.12, .56);
      c.parts.push(lamps);
    }
    finishCar(c, index);
    const contactPatch = c.contact = cars[0].contact.clone();
    contactPatch.scale.set(1.28, 1.29, 1);
    c.parts.push(contactPatch);
  })().catch((error) => {
    c.preparing = null;
    c.parts = null;
    throw error;
  }));
}
async function chooseCar(index) {
  if (!cars[0].parts || mode !== "menu") return;
  const token = ++pickToken,
    c = cars[index];
  loadingCar = true;
  by("go").disabled = true;
  try {
    if (!c.parts) by("dragHint").textContent = "Đang tải " + c.name + "…";
    await prepareCar(index);
    if (token !== pickToken) return;
    for (const o of cars[selected].parts) o.removeFromParent();
    if (index!==selected && !tuning.calm)
      canvas.animate([{opacity:.68},{opacity:1}],{duration:160,easing:"ease-out"});
    selected = index;
    revUntil = 0;
    fitDriver();
    lastStudioFrame = "";
    for (const o of c.parts) studio.add(o);
    menuText();
    by("dragHint").textContent = "Kéo để xoay 360°  /  Cuộn để thu phóng";
  } catch (e) {
    console.error(e);
    by("dragHint").textContent = "Không tải được mẫu xe này";
  } finally {
    if (token !== pickToken) return;
    loadingCar = false;
    by("go").disabled = !!device && !handReady;
  }
}
for (const [i, c] of cars.entries()) {
  const button = document.createElement("button");
  button.textContent = c.make;
  button.onclick = () => chooseCar(i);
  by("choices").append(button);
}
for (const [name, hex] of Object.entries({
  Cam: "#ff611c",
  Đỏ: "#ec1022",
  Vàng: "#ffc21d",
  Xanh: "#1264f3",
  Ngọc: "#00b89a",
  Trắng: "#ecf3ff",
  Đen: "#171c26",
})) {
  const button = document.createElement("button");
  button.title = name;
  button.setAttribute("aria-label", name);
  button.dataset.hex = hex;
  button.style.backgroundColor = hex;
  button.onclick = () => {
    cars[selected].color = hex;
    colorCar();
  };
  by("swatches").append(button);
}
let orbiting = false,
  revUntil = 0;
by("rev").onclick = () => {
  if (loadingCar || !cars[selected].parts) return;
  audioOn();
  orbiting = false;
  azimuth = Math.atan2(Math.sin(azimuth), Math.cos(azimuth));
  revUntil = clock + 2.1;
};
by("angle").onclick = () => {
  revUntil = 0;
  orbiting = !orbiting;
  lastStudioFrame = "";
};
function flashHeadlights() {
  flashAt = performance.now();
  if (mode === "race") answerBeacon();
}
by("flash").onclick = flashHeadlights;
addEventListener("keydown", (e) => {
  if (!deck && e.code === "KeyF" && !e.repeat) flashHeadlights();
});
function flashing() {
  const t = performance.now() - flashAt;
  return flashAt > 0 && (t < 145 || (t > 236 && t < 406));
}
const canvas = renderer.domElement;
canvas.onpointerdown = (e) => {
  if (mode === "menu" && !fitting) {
    orbiting = false;
    revUntil = 0;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  }
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  azimuth += (e.clientX - drag[0]) * 0.009;
  drag = [e.clientX, e.clientY];
};
canvas.onlostpointercapture = () => (drag = null);
canvas.onwheel = (e) => {
  if (mode === "menu" && !fitting) {
    e.preventDefault();
    zoom = THREE.MathUtils.clamp(zoom + e.deltaY * 0.00085, 0.76, 1.42);
  }
};
// Giữ ga duy trì lửa cam, nitro tăng cả chiều dài và bề rộng luồng lửa.
const exhaust = new THREE.Group();
// Tọa độ tâm miệng pô đo trên từng xe sau khi căn mô hình (mét).
const outlets = [
  [
    [-0.08, 0.284, 1.756],
    [0.08, 0.284, 1.756],
  ],
  [
    [-0.103, 0.688, 2.13],
    [0.103, 0.688, 2.13],
    [-0.103, 0.548, 2.085],
    [0.103, 0.548, 2.085],
  ],
  [
    [-0.105, 0.431, 2.24],
    [0, 0.431, 2.24],
    [0.105, 0.431, 2.24],
  ],
];
const jets = Array.from({ length: 4 }, (_, index) => {
  // Hai dải cắt nhau dọc trục pô. Mép mờ dần, gốc lửa luôn cố định.
  const plume = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      phase: { value: 0 },
      boostMix: { value: 0 },
      power: { value: 0 },
    },
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float phase, boostMix, power;
      void main(){
        float t=st.y;
        float x=st.x*2.-1.;
        x+=t*(.09*sin(19.*t-phase)+.06*sin(31.*t-1.65*phase));
        float r=abs(x)/max(.04,(.51+.24*sin(t*4.1))*(1.-t*.70));
        float turbulence=.84+.12*sin(t*34.-phase+x*5.)+.05*cos(t*67.-phase*2.);
        float a=(1.-smoothstep(.1,1.,r))*(1.-smoothstep(.12,.99,t))*turbulence;
        vec3 edge=mix(vec3(1.,.115,.009),vec3(.025,.32,1.),boostMix);
        vec3 core=mix(vec3(1.,.76,.21),vec3(.28,.93,1.),boostMix);
        vec3 c=mix(edge,core,(1.-smoothstep(.0,.66,r+t)));
        gl_FragColor=vec4(c,a*power*.87);
        #include <colorspace_fragment>
      }`,
  });
  const sheet = new THREE.PlaneGeometry(0.19, 1);
  sheet.translate(0, 0.5, 0);
  sheet.rotateX(Math.PI / 2);
  for (const angle of [0, Math.PI / 2]) {
    const mesh = new THREE.Mesh(sheet, material);
    mesh.rotation.z = angle;
    plume.add(mesh);
  }
  const ember = luminous(0xff8623);
  flare(plume, ember, 0, 0, 0.05, 0.28, 0.24);
  exhaust.add(plume);
  return { plume, ember, uniforms: material.uniforms, index };
});
// Giữ số đèn ổn định để tránh biên dịch lại shader khi đạp ga.
const exhaustLight = new THREE.PointLight(0xff7114, 0, 1.7);
scene.add(exhaustLight);
let jetPower = 0, jetMix = 0;
const jetColor = new THREE.Color(), hotJet = new THREE.Color(0xff5210), blueJet = new THREE.Color(0x258bff);
function showExhaust(dt) {
  const preview = mode === "menu" && revUntil - clock > 0.45;
  const racing = (deck && page===9) || mode === "race" || (mode==="story" && storyBeat===2);
  const nitrous = racing && boost;
  const braking = keys.has("ArrowDown") || gesture === "Phanh";
  const throttle =
    preview ||
    (racing &&
      !braking &&
      (mode==="story" || keys.has("ArrowUp") || gesture === "Tăng ga" || nitrous));
  const targetPower = throttle
    ? nitrous
      ? 1
      : 0.74 + 0.055 * Math.sin(clock * 27)
    : 0;
  // Chiều dài và màu thay đổi liên tục khi chuyển từ ga sang nitro rồi nhả ga.
  if (!racing && !preview) jetPower = jetMix = 0;
  jetPower += (targetPower-jetPower) * (1-Math.exp(-dt*(throttle ? 32 : 17)));
  jetMix += (Number(nitrous)-jetMix) * (1-Math.exp(-dt*(nitrous ? 32 : 13)));
  const power = jetPower;
  exhaust.visible = power > .015;
  exhaustLight.intensity = exhaust.visible && racing ? power * 1.1 : 0;
  if (!exhaust.visible) return;
  const parent = preview ? studio : player;
  if (exhaust.parent !== parent) parent.add(exhaust);
  const ports = outlets[selected];
  jetColor.copy(hotJet).lerp(blueJet,jetMix);
  exhaustLight.color.copy(jetColor);
  exhaustLight.position
    .set(0, ports[0][1], ports[0][2] + 0.23)
    .applyQuaternion(player.quaternion)
    .add(player.position);
  for (const { plume, ember, uniforms, index } of jets) {
    const port = ports[index];
    plume.visible = !!port;
    if (!port) continue;
    plume.position.fromArray(port);
    const width = (selected === 2 ? 0.73 : 1) * (1 + .48 * jetMix);
    const phase = clock * 34 + index * 2.1;
    plume.scale.set(
      width,
      width,
      (.81 + .51 * jetMix) * power * (1 + 0.09 * Math.sin(phase)),
    );
    uniforms.phase.value = phase;
    uniforms.boostMix.value = jetMix;
    uniforms.power.value = power;
    ember.color.copy(jetColor);
    ember.opacity = power * 0.65;
  }
}
let lastStudioFrame = "";
function renderStudio(dt) {
  paintLight.value.set(0,0,0,0);
  const ratio = innerWidth / innerHeight,
    mobile = ratio < 1.08;
  const aspect = ratio / (16 / 9);
  const pan = reducedMotion.matches
    ? 0
    : Math.sin(azimuth + 0.87) * 0.032 + Math.sin(clock * 0.22) * 0.009;
  pit.repeat.set(Math.min(1, aspect) * 0.94, Math.min(1, 1 / aspect) * 0.94);
  pit.offset.set(
    (1 - pit.repeat.x) * 0.55 + pan * 0.65,
    (1 - pit.repeat.y) * 0.5,
  );
  if (orbiting && !drag) azimuth += dt * 0.32;
  const revving = clock < revUntil;
  const orbitLabel = orbiting ? "Dừng xoay" : "Xoay 360°";
  if (by("angle").textContent !== orbitLabel)
    by("angle").textContent = orbitLabel;
  if (revving) azimuth += (-2.77 - azimuth) * (1 - Math.exp(-dt * 6));
  sound?.tick();
  showExhaust(dt);
  const distance =
    (mobile
      ? Math.max(8.4, 8.9 / ratio)
      : Math.max(5.8, (selected === 0 ? 9.85 : 11.8) / ratio)) * zoom;
  viewer.aspect = ratio;
  viewer.position.set(
    Math.sin(azimuth) * Math.cos(tilt) * distance,
    1.22,
    -Math.cos(azimuth) * Math.cos(tilt) * distance,
  );
  viewer.lookAt(0, 0.62, 0);
  viewer.setViewOffset(
    innerWidth,
    innerHeight,
    mobile ? 0 : -0.115 * innerWidth,
    mobile ? -0.02 * innerHeight : -0.042 * innerHeight,
    innerWidth,
    innerHeight,
  );
  const night = 1 - skyTime().day;
  for (const m of cars[selected].materials || []) m.envMapIntensity = 1.14 - night * 0.21;
  for (const m of cars[selected].tailLamps || []) m.emissiveIntensity = 0.74 + night;
  if (cars[selected].rearBrake) cars[selected].rearBrake.value = .34 + .55 * night;
  if (night !== pit.userData.night.value) {
    pit.userData.night.value = night;
    studio.environmentIntensity = 1 - 0.42 * night;
    const lights = studio.children.filter(
      (o) => o.isHemisphereLight || o.isDirectionalLight,
    );
    lights[0].intensity = 1.05 - 0.57 * night;
    lights[1].intensity = 2.1 - 1.65 * night;
    lights[1].color.set(0xfff4e2).lerp(new THREE.Color(0x759cff), night);
    lights[2].intensity = 2.4 - 0.54 * night;
    pitSun.intensity = 2 - 1.85 * night;
    pitLane.children[0].intensity = 2.6 - 2.1 * night;
  }
  white.opacity = flashing() ? 1 : 0.38 + 0.49 * night;
  rear.opacity = 0.15 + 0.6 * night;
  if (cars[selected].strips) for (const strip of cars[selected].strips) strip.opacity = rear.opacity;
  studioBeam.intensity = flashing() ? 36 : night * 7;
  const animated = !reducedMotion.matches;
  if (fitting) return renderFitting();
  const key = [
    selected,
    cars[selected].color,
    azimuth,
    tilt,
    zoom,
    innerWidth,
    innerHeight,
    white.opacity,
    night,
    pit.version,
    !!cars[0].parts,
    exhaust.visible,
    animated ? Math.floor(clock * 120) : 0,
  ].join("/");
  if (key !== lastStudioFrame || revving || loadingCar) {
    renderer.render(studio.userData.backdrop, viewer);
    renderer.autoClear = false;
    if (animated) renderPitLane(ratio);
    renderer.clearDepth();
    renderer.render(studio, viewer);
    renderer.autoClear = true;
    lastStudioFrame = key;
  }
}
if (!deck) {
  document.body.classList.add("lobby");
  player.visible = false;
  menuText();
  by("go").textContent = "ĐUA NGAY  →";
  by("hand").textContent = "Webcam";
}
by("flashRace").onclick = flashHeadlights;
if (!deck)
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target !== by("music") && e.target !== radio && mode === "menu" && !document.body.classList.contains("cinema"))
        playMusic();
    },
    { once: true },
  );
