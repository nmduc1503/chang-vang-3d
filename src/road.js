// Xe ở gần gốc tọa độ. Dịch chuyển mặt đường theo quãng đường đã chạy để tránh sai số.
let dist = 0;
function curve(s) {
  return 19 * Math.sin(s / 69) + 7 * Math.sin(s / 34);
}
function center(d) {
  return curve(dist + d) - curve(dist) - d * (curve(dist + 1) - curve(dist));
}
function decode(id) {
  const b = atob(document.getElementById(id).textContent);
  const bytes = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
  return bytes;
}
const env = new THREE.TextureLoader().load(
  "data:image/jpeg;base64,@@reflections.jpg@@",
  (t) => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    scene.environment = t;
  },
);
const pavement = new THREE.TextureLoader().load(
  "data:image/jpeg;base64,@@asphalt.jpg@@",
);
pavement.wrapS = pavement.wrapT = THREE.RepeatWrapping;
pavement.colorSpace = THREE.SRGBColorSpace;
pavement.anisotropy = 8;
let paint;
const paints = new Set();
new GLTFLoader().parse(
  decode("carData").buffer,
  "",
  (asset) => {
    const model = asset.scene;
    const bounds = () => new THREE.Box3().setFromObject(model);
    const front = model.getObjectByName("Obj_Bumper_Front");
    if (front) {
      const v = new THREE.Box3()
        .setFromObject(front)
        .getCenter(new THREE.Vector3())
        .sub(bounds().getCenter(new THREE.Vector3()));
      model.rotation.y += Math.atan2(v.x, -v.z);
    }
    const size = bounds().getSize(new THREE.Vector3());
    model.scale.multiplyScalar(4.83 / size.z);
    const b = bounds(),
      mid = b.getCenter(new THREE.Vector3());
    model.position.set(-mid.x, 0.025 - b.min.y, -mid.z);
    model.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (m.name === "Mt_Body") {
        paint = m;
        paints.add(m);
        m.color.set("#ff7819");
        m.metalness = 0.52;
        m.roughness = 0.21;
      }
      if (m.name === "Mt_Reflector_TL") {
        m.emissive.set("#e7190c");
        m.emissiveIntensity = 1.6;
      }
      if (m.name === "Mt_AlloyWheels") {
        m.color.set(0xd4d7dc);
        m.metalness = 0.65;
        m.roughness = 0.31;
        m.emissive.set(0x29272a);
      }
      if (m.name === "Mt_Shadow_Plane") o.visible = false;
    });
    player.clear();
    player.add(model);
    rigWheels(model);
    model.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    for (const side of [-1, 1]) {
      flare(player, white, side * 0.815, 0.599, -1.88, 0.82, 0.41);
      flare(player, rear, side * 0.73, 0.692, 2.07, 1.2, 0.55);
    }
    const shadow = document.createElement("canvas");
    shadow.width = shadow.height = 128;
    const c = shadow.getContext("2d");
    const grad = c.createRadialGradient(64, 64, 23, 64, 64, 64);
    grad.addColorStop(0, "#02030aff");
    grad.addColorStop(0.54, "#040409cb");
    grad.addColorStop(1, "#0000");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(3.75, 6.7),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadow),
        transparent: true,
        depthWrite: false,
      }),
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.031;
    player.add(ao);
  },
  console.error,
);
const strips = [];
function ribbon(x, w, c, h = 0, period = 0) {
  const geo = new THREE.BufferGeometry(),
    pts = [],
    idx = [];
  for (let j = 0; j <= 115; j++) {
    pts.push(0, h, 0, 0, h, 0);
    let i = j * 2;
    if (j && (!period || j % period === 1))
      idx.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  geo.setIndex(idx);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const o = part(scene, geo, c);
  if (w === 0.38) {
    const wallUV = geo.attributes.position;
    for (let k = 0; k < wallUV.count; k += 2) wallUV.setY(k, h + 0.145);
  }
  if (w === 13) {
    let uv = [];
    for (let j = 0; j <= 115; j++) uv.push(0, j / 4, 2, j / 4);
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    o.material = new THREE.MeshBasicMaterial({
      map: pavement,
      color: 0xaaa6ad,
      side: THREE.DoubleSide,
    });
  }
  o.frustumCulled = false;
  strips.push({ pos: geo.attributes.position, x, w, period });
}
ribbon(0, 480, "#47444b", -0.12);
ribbon(0, 13, "#302940");
for (const s of [-1, 1]) {
  ribbon(6.3 * s, 0.15, "#ffd09a", 0.013);
  ribbon(2.1 * s, 0.12, "#cfa5a3", 0.015, 4);
  ribbon(6.85 * s, 0.7, "#ea685d", 0.01);
  ribbon(6.85 * s, 0.7, "#fff0c5", 0.02, 2);
  ribbon(7.55 * s, 0.18, "#e9a38b", 0.62);
  ribbon(7.55 * s, 0.17, "#332640", 0.36);
}
for (const side of [-1, 1]) {
  for (let j = 0; j < 6; j++)
    ribbon(side * 7.42, 0.38, "#909199", 0.14 * j + 0.04);
  ribbon(side * 7.42, 0.43, "#ebe1d2", 0.88);
  ribbon(side * 7.42, 0.45, "#ff6134", 0.9, 4);
}
const palms = [];
for (let j = 0; j < 36; j++) {
  const g = new THREE.Group();
  scene.add(g);
  const s = j % 2 ? 1 : -1,
    h = 4 + rand() * 5;

  const pole = part(
    g,
    new THREE.CylinderGeometry(0.045, 0.105, 6.4, 10),
    0x373845,
    0,
    3.2,
    0,
  );
  box(g, 0x3f4048, -s * 0.82, 6.36, 0, 1.7, 0.095, 0.12);
  box(g, 0x333541, -s * 1.7, 6.35, 0, 0.94, 0.13, 0.35);
  box(g, "#ffe4a2", -s * 1.7, 6.27, 0, 0.85, 0.045, 0.29);
  box(g, 0x494954, 0, 0.42, 0, 0.27, 0.84, 0.27);
  box(g, "#ffce73", 0, 0.84, 0, 0.25, 0.12, 0.25);
  palms.push({ g, x: s * (8 + rand() * 4), d: j * 5.9 });
}
function road() {
  pavement.offset.y = dist / 8;
  for (const { pos, x, w, period } of strips) {
    for (let i = 0; i <= 115; i++) {
      let d = 2 * i - 25 - (period ? dist % (period * 2) : 0),
        mid = center(d) + x;
      pos.setXYZ(i * 2, mid - w / 2, pos.getY(i * 2), -d);
      pos.setXYZ(i * 2 + 1, mid + w / 2, pos.getY(i * 2 + 1), -d);
    }
    pos.needsUpdate = true;
  }
  for (const { g, x, d } of palms) {
    let ahead = ((d - (dist % 212.4) + 212.4) % 212.4) - 17;
    g.position.set(center(ahead) + x, 0, -ahead);
  }
}
