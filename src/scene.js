// Khởi tạo cảnh và các khối hình dùng chung. Đơn vị chiều dài là mét.
const deck = document.documentElement.dataset.mode === "slides",
  scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(48, 1, 0.1, 350);
const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Đường cong nén vùng sáng theo kênh lớn nhất để giữ sắc sơn và ánh đèn.
// Chỉ áp dụng cho vật liệu được chiếu sáng. HUD vẫn do trình duyệt vẽ.
THREE.ShaderChunk.tonemapping_pars_fragment =
  THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    "vec3 CustomToneMapping( vec3 color ) { return color; }",
    `vec3 CustomToneMapping(vec3 color) {
      vec3 c = max(color * toneMappingExposure, vec3(0.0));
      float peak = max(max(c.r,c.g),c.b);
      float shoulder = max(peak - 0.65, 0.0);
      float mapped = min(peak,0.65) + 0.35 * shoulder / (0.35 + shoulder);
      c *= mapped / max(peak,0.00001);
      return mix(c,vec3(mapped),0.32*smoothstep(1.1,4.5,peak));
    }`,
  );
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.14;
function maxRatio() {
  return Math.max(
    0.8,
    Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(3100000 / (innerWidth * innerHeight)),
    ),
  );
}
let seed = 35;
function rand() {
  return (seed = (seed * 48271) % 2147483647) / 2147483647;
}
const sky = document.createElement("canvas"),
  ctx = sky.getContext("2d");
sky.width = 2048;
sky.height = 1152;
function skyPaint() {
  const gradient = ctx.createLinearGradient(0, 0, 0, 660);
  ["#332063", "#984479", "#f67170", "#ffab60", "#ffd792"].forEach((c, i) =>
    gradient.addColorStop(i / 4, c),
  );
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 2048, 1152);
  const x = 1440,
    y = 380;
  const halo = ctx.createRadialGradient(x, y, 120, x, y, 520);
  halo.addColorStop(0, "#ffcc66a1");
  halo.addColorStop(1, "#ff824000");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 2048, 900);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 172, 0, 7);
  ctx.clip();
  ctx.fillStyle = "#fff6b3";
  ctx.fillRect(x - 180, y - 180, 360, 200);
  for (let j = 0; j < 9; j++)
    ctx.fillRect(x - 180, y + 21 + j * 19, 360, 17 - j * 1.6);
  ctx.restore();
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle = "#ffe4bf33";
    ctx.fillRect(rand() * 2048, rand() * 440, rand() * 160, rand() * 3);
  }
  for (let l = 0; l < 4; l++) {
    ctx.fillStyle = ["#bd5672", "#864069", "#532d59", "#322448"][l];
    ctx.beginPath();
    ctx.moveTo(0, 1050);
    for (let i = 0; i <= 2100; i += 35)
      ctx.lineTo(
        i,
        435 +
          l * 66 +
          Math.sin(i / 153 + l) * 52 +
          Math.cos(i / 66) * 25 +
          rand() * 27,
      );
    ctx.lineTo(2100, 1152);
    ctx.fill();
  }
}
skyPaint();
const bg = new THREE.CanvasTexture(sky);
bg.colorSpace = THREE.SRGBColorSpace;
scene.background = bg;
scene.fog = new THREE.Fog(0xe9bab1, 48, 180);
scene.add(new THREE.HemisphereLight(0xfff7ec, 0x8a8392, 1.35));
const light = new THREE.DirectionalLight(0xffcf96, 2.8);
light.position.set(14, 14, -14);
scene.add(light);
const mats = new Map();
function part(parent, geo, c, x = 0, y = 0, z = 0) {
  if (!mats.has(c))
    mats.set(
      c,
      typeof c === "string"
        ? new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({
            color: c,
            flatShading: true,
            side: THREE.DoubleSide,
          }),
    );
  const obj = new THREE.Mesh(geo, mats.get(c));
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
const cube = new THREE.BoxGeometry();
function box(g, c, x, y, z, w, h, d) {
  const o = part(g, cube, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function hull(g, c, rows) {
  let pts = [],
    idx = [];
  for (const [z, w, y, b] of rows) {
    let i = pts.length / 3;
    pts.push(-w, b, z, w, b, z, w * 0.91, y, z, -w * 0.91, y, z);
    if (i)
      for (let j = 0; j < 4; j++) {
        let a = i + j,
          b = i + ((j + 1) % 4);
        idx.push(a, b, b - 4, a, b - 4, a - 4);
      }
  }
  let n = pts.length / 3;
  idx.push(0, 1, 2, 0, 2, 3, n - 4, n - 3, n - 2, n - 4, n - 2, n - 1);
  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return part(g, geo, c);
}
function car(c) {
  const g = new THREE.Group();
  scene.add(g);
  const dark = 0x171426;
  part(g, new THREE.CircleGeometry(1, 32), "#181329", 0, 0.018, 0).rotation.x =
    -Math.PI / 2;
  g.children[0].scale.set(1.55, 2.69, 1);
  hull(g, c, [
    [-2.35, 1, 0.54, 0.23],
    [-1.55, 1.16, 0.83, 0.18],
    [-0.55, 1.12, 0.86, 0.16],
    [0.7, 1.1, 0.91, 0.16],
    [1.58, 1.19, 1, 0.22],
    [2.19, 1.13, 0.89, 0.27],
  ]);
  hull(g, 0x231e3c, [
    [-1.14, 0.94, 0.84, 0.81],
    [-0.22, 0.85, 1.39, 0.82],
    [0.65, 0.86, 1.39, 0.85],
    [1.55, 1, 0.97, 0.91],
  ]);
  box(g, c, 0, 1.39, 0.22, 1.6, 0.065, 0.92);
  for (let j = 0; j < 6; j++) {
    box(
      g,
      dark,
      0,
      1.35 - j * 0.066,
      0.81 + j * 0.128,
      1.61 + j * 0.045,
      0.045,
      0.11,
    );
  }
  for (const s of [-1, 1]) {
    for (const z of [-1.49, 1.43])
      for (const [r, w, col, offset] of [
        [0.426, 0.35, 0x10101d, 1.04],
        [0.295, 0.04, 0xaca8a2, 1.218],
        [0.241, 0.05, dark, 1.22],
        [0.134, 0.055, 0xe9aa59, 1.23],
      ]) {
        const wheel = part(
          g,
          new THREE.CylinderGeometry(r, r, w, 28),
          col,
          s * offset,
          0.43,
          z,
        );
        wheel.rotation.z = Math.PI / 2;
      }
    box(g, dark, s * 1.115, 0.22, 0, 0.1, 0.14, 2.12);
    box(g, c, s * 1.14, 1, -0.65, 0.3, 0.12, 0.21);
    box(g, c, s * 0.85, 1.16, 1.11, 0.14, 0.12, 1.04).rotation.x = 0.45;
    box(g, dark, s * 0.82, 1.05, 1.94, 0.08, 0.24, 0.13);
    box(g, "#fff6bb", s * 0.67, 0.47, -2.36, 0.55, 0.095, 0.025);
    for (let i = 0; i < 3; i++)
      box(
        g,
        "#ff3542",
        s * (0.48 + i * 0.215),
        0.726,
        2.227,
        0.17,
        0.14,
        0.025,
      );
    part(
      g,
      new THREE.CylinderGeometry(0.09, 0.09, 0.18, 16),
      0x9896a1,
      s * 0.76,
      0.275,
      2.22,
    ).rotation.x = Math.PI / 2;
  }
  box(g, dark, 0, 0.7, 2.2, 2.15, 0.266, 0.04);
  box(g, dark, 0, 0.32, 2.2, 2.18, 0.19, 0.09);
  box(g, "#ffda88", 0, 0.52, 2.226, 0.47, 0.115, 0.02);
  box(g, dark, 0, 1.19, 1.96, 2.45, 0.07, 0.27);
  return g;
}
const player = car(0xff4824);
