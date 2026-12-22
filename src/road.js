// Xe ở gần gốc tọa độ. Dịch chuyển mặt đường theo quãng đường đã chạy để tránh sai số.
let dist = 0;
function curve(s) {
  if (deck) return 19 * Math.sin(s / 69) + 7 * Math.sin(s / 34);
  const radius = [105, 82, 52, 75, 63][level - 1];
  return 18 * Math.sin(s / radius) + 5 * Math.sin(s / (radius * 0.55));
}
function center(d) {
  return curve(dist + d) - curve(dist) - d * (curve(dist + 1) - curve(dist));
}
function decode(id) {
  if (Uint8Array.fromBase64)
    return Uint8Array.fromBase64(document.getElementById(id).textContent);
  const b = atob(document.getElementById(id).textContent);
  const bytes = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
  return bytes;
}
// Tệp GLB được nén trong HTML, giữ nguyên tài nguyên gốc và khả năng mở file://.
async function loadCarModel(id) {
  const bytes = decode(id);
  if (!window.DecompressionStream)
    throw new Error("Cần Chrome hỗ trợ DecompressionStream để mở mô hình xe.");
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  const model = await new GLTFLoader().parseAsync(buffer, "");
  document.getElementById(id).textContent = "";
  return model;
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
  () => { aggregate.needsUpdate = true; },
);
pavement.wrapS = pavement.wrapT = THREE.RepeatWrapping;
pavement.colorSpace = THREE.SRGBColorSpace;
pavement.anisotropy = 8;
let paint;
const paints = new Set();
loadCarModel("carData").then(
  (asset) => {
    const model = asset.scene;
    const bounds = () => new THREE.Box3().setFromObject(model, true);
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
      let m = o.material;
      if (m.name === "Mt_Body") {
        m = o.material = new THREE.MeshPhysicalMaterial({
          name: "Mt_Body",
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.45,
        });
        paint = m;
        paints.add(m);
        m.color.set("#ff7819");
        m.metalness = 0.52;
        m.roughness = 0.17;
      }
      if (m.name === "Mt_Reflector_TL") {
        m.emissive.set("#e7190c");
        m.emissiveIntensity = 1.6;
      }
      if (m.name === "Mt_AlloyWheels") {
        m.color.set(0x44474c);
        m.metalness = 0.65;
        m.roughness = 0.31;
        m.emissive.set(0x08090a);
      }
      if (m.name === "Mt_WindScreens") {
        m.transparent = true;
        m.opacity = 0.24;
        m.depthWrite = false;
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
      flare(player, white, side * 0.65, 0.514, -1.53, 0.68, 0.33);
      flare(player, rear, side * 0.53, 0.654, 1.74, 0.99, 0.41);
    }
    // Dùng kích thước phần thân nhìn thấy khi đặt bóng dưới gầm.
    cars[0].contact = groundShadow(player, 1.58, 3.64);
    installBase(model);
  },
  error => {
    console.error(error);
    by("watchIntro").textContent = "Không tải được xe. Hãy mở bằng Chrome mới.";
    by("notice").textContent = error.message;
  },
);
const strips = [];
function ribbon(x, w, c, h = 0, period = 0) {
  const geo = new THREE.BufferGeometry(),
    pts = [],
    idx = [];
  for (let j = 0; j <= 144; j++) {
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
    for (let j = 0; j <= 144; j++) uv.push(0, j / 4, 2, j / 4);
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    o.material = new THREE.MeshBasicMaterial({
      map: pavement,
      color: 0xaaa6ad,
      side: THREE.DoubleSide,
    });
  }
  o.frustumCulled = false;
  strips.push({ pos: geo.attributes.position, x, w, period, mesh: o });
}
ribbon(0, 480, "#47444b", -0.12);
ribbon(0, 13, "#302940");
for (const s of [-1, 1]) {
  ribbon(6.3 * s, 0.15, "#ffd09a", 0.013);
  ribbon(2.1 * s, 0.12, "#f3efdd", 0.015, 4);
  ribbon(6.91 * s, 0.85, "#56565c", 0.01);
  ribbon(6.91 * s, 0.065, "#f5d59d", 0.02);
  ribbon(10.36 * s, 6.02, "#666873", 0.025);
}
for (const side of [-1, 1]) {
  for (let j = 0; j < 6; j++)
    ribbon(side * 7.42, 0.38, "#909199", 0.14 * j + 0.04);
  ribbon(side * 7.42, 0.43, "#ebe1d2", 0.88);
  ribbon(side * 7.42, 0.45, "#efae4d", 0.9, 6);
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
  palms.push({ g, x: s * 8.15, d: j * 5.9 });
}
// Các dải phân làn cùng chu kỳ dùng chung độ cong tại mỗi điểm.
const roadSamples = new Map();
for (const strip of strips)
  if (!roadSamples.has(strip.period))
    roadSamples.set(strip.period, new Float32Array(145));
function road() {
  for (const [period, samples] of roadSamples) {
    const shift = period ? dist % (period * 2) : 0;
    for (let i = 0; i < samples.length; i++)
      samples[i] = center(2 * i - 81 - shift);
  }
  pavement.offset.y = dist / 8;
  for (const { pos, x, w, period, mesh } of strips) {
    if (w === 480) mesh.visible = deck || level !== 3;
    for (let i = 0; i <= 144; i++) {
      let d = 2 * i - 81 - (period ? dist % (period * 2) : 0),
        mid = roadSamples.get(period)[i] + x;
      pos.setXYZ(
        i * 2,
        mid - (w === 0.38 ? 0.013 : w / 2),
        pos.getY(i * 2),
        -d,
      );
      pos.setXYZ(
        i * 2 + 1,
        mid + (w === 0.38 ? 0.013 : w / 2),
        pos.getY(i * 2 + 1),
        -d,
      );
    }
    pos.needsUpdate = true;
  }
  for (const { g, x, d } of palms) {
    let ahead = ((d - (dist % 212.4) + 212.4) % 212.4) - 65;
    g.position.set(center(ahead) + x, 0, -ahead);
  }
}
