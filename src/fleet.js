// Gom các mảnh tĩnh cùng vật liệu trong hệ tọa độ của xe.
// Trục bánh có chuyển động riêng nên không đưa vào nhóm thân vỏ.
function batchBody(root) {
  if (!THREE.BatchedMesh) return;
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const groups = new Map();
  root.traverseVisible((mesh) => {
    if (
      !mesh.isMesh ||
      mesh.isSkinnedMesh ||
      mesh.material.transparent ||
      mesh.children.length ||
      !mesh.geometry.index
    )
      return;
    if (
      Object.values(mesh.geometry.attributes).some(
        (a) => a.isInterleavedBufferAttribute,
      )
    )
      return;
    const key =
      mesh.material.uuid +
      Object.keys(mesh.geometry.attributes).sort().join(",");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(mesh);
  });
  for (const objects of groups.values()) {
    if (objects.length < 3) continue;
    const vertices = objects.reduce(
      (total, o) => total + o.geometry.attributes.position.count,
      0,
    );
    const indices = objects.reduce(
      (total, o) => total + o.geometry.index.count,
      0,
    );
    const combined = new THREE.BatchedMesh(
      objects.length,
      vertices,
      indices,
      objects[0].material,
    );
    combined.castShadow = false;
    combined.perObjectFrustumCulled = false;
    combined.sortObjects = false;
    for (const piece of objects) {
      const id = combined.addGeometry(piece.geometry);
      combined.setMatrixAt(
        id,
        new THREE.Matrix4().multiplyMatrices(inverse, piece.matrixWorld),
      );
      piece.removeFromParent();
    }
    root.add(combined);
  }
}
// Dùng chung hình học giữa các xe cùng mẫu. Mỗi chiếc có sơn riêng và trục bánh riêng.
const movingHubs = [];
// Bóng tiếp xúc bám gầm và bốn bánh, dùng chung một mặt nạ cho cả đoàn.
const contact = new THREE.MeshBasicMaterial({
  map: contactMap(), transparent: true, depthWrite: false, toneMapped: false,
});
function contactMap() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(128,256);
  for (let j=0; j<256; j++) for (let i=0; i<128; i++) {
    const x = Math.abs(i-63.5)/64, z = Math.abs(j-127.5)/128;
    const body = Math.exp(-((x/0.67)**4 + (z/0.72)**4));
    const tire = Math.exp(-(((x-0.53)/0.14)**2 + ((z-0.52)/0.15)**2));
    const a = Math.min(0.98, body*0.91 + tire*0.62);
    image.data.set([3,5,12,Math.round(a*255)], (128*j+i)*4);
  }
  ctx.putImageData(image,0,0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
function groundShadow(g, w, d) {
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w*1.62,d*1.37), contact);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.028;
  shadow.renderOrder = 1;
  g.add(shadow);
  return shadow;
}
// Chỉ vẽ một đường bao khi tính bóng xe khác. Giữ chi tiết cho hình ảnh chính.
const casterOnly = new THREE.MeshBasicMaterial({colorWrite:false, depthWrite:false});
function shadowShell(group) {
  const { width, length, type } = group.userData;
  const r = width*0.46, l = length*0.48, h = type==="m5" ? 1.4 : 1.16;
  const shell = hull(group, 0x141419, [
    [-l,r*.93,.58,.16],[-l*.62,r,.8,.12],[-.42,r*.88,h,.12],
    [.63,r*.88,h,.12],[l*.68,r,.83,.12],[l,r*.96,.74,.19],
  ]);
  shell.material = casterOnly;
  shell.castShadow = true;
}
function assembleCar(group, source, color) {
  const car = source.clone(true);
  const bmw = group.userData.type === "m5",
    lambo = group.userData.type === "aventador";
  if (bmw) car.rotation.y = Math.PI;
  if (!lambo) centerModel(car, group.userData.length);
  // Mặt phẳng bóng trong tài nguyên cũ lớn hơn thân Lamborghini.
  if (lambo) {
    car.updateMatrixWorld(true);
    const length = new THREE.Box3().setFromObject(car.getObjectByName("Obj_Bumper_Rear"),true).max.z;
    const front = new THREE.Box3().setFromObject(car.getObjectByName("Obj_Bumper_Front"),true).min.z;
    const factor = group.userData.length / (length-front);
    car.scale.multiplyScalar(factor);
    car.position.multiplyScalar(factor);
  }
  const wheelsToRig = [];
  let bodyPaint, glass;
  car.traverse((o) => {
    if (
      /^(3DWheel_(Front|Rear)_[LR]|wheel_(rr|rl|fl|fr)$|Obj_DiscRotor_)/.test(
        o.name,
      )
    )
      wheelsToRig.push(o);
    if (!o.isMesh) return;
    o.castShadow = false;
    const name = o.material.name;
    if (o.name === "body" || /Body_Color|Mt_Body|^bM_CarPaint_Max/.test(name)) {
      bodyPaint ??= new THREE.MeshPhysicalMaterial({
        color,
        clearcoat: 0.94,
        metalness: 0.58,
        roughness: 0.25, clearcoatRoughness: 0.12,
      });
      o.material = bodyPaint;
      fleetPaints.add(bodyPaint);
    } else if (/LightGlassNormal_OuterRed|LightGlass_Red|Mt_Reflector_TL/.test(name) || o.name === "brakes") {
      o.material = o.material.clone();
      // Thấu kính nhỏ không cần lượt khúc xạ toàn cảnh của MeshPhysicalMaterial.
      if (o.material.transmission) {
        o.material.transmission = 0;
        o.material.transparent = true;
        o.material.opacity = .72;
        o.material.depthWrite = false;
      }
      o.material.emissive.set(0xff1403);
      o.material.emissiveIntensity = 1.14;
    } else if (/Glass_Gray|Glass_Window|Mt_WindScreens/.test(name)) {
      glass ??= new THREE.MeshStandardMaterial({
        color: 0x294256,
        metalness: 0.55,
        roughness: 0.16,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
      o.material = glass;
    } else if (o.material.transmission) {
      o.material = o.material.clone();
      o.material.transmission = 0;
      o.material.transparent = true;
      o.material.opacity = 0.38;
    }
  });
  group.clear();
  group.add(car);
  groundShadow(group, group.userData.width, group.userData.length);
  shadowShell(group);
  // Tâm hình học của bánh BMW khác gốc tọa độ của tệp xuất.
  const hubs = [];
  for (const o of wheelsToRig) {
    const hub = new THREE.Group();
    car.updateMatrixWorld(true);
    hub.position.copy(
      new THREE.Box3().setFromObject(o, true).getCenter(new THREE.Vector3()),
    );
    group.worldToLocal(hub.position);
    group.add(hub);
    hub.attach(o);
    if (bmw) batchBody(hub);
    hubs.push(hub);
    movingHubs.push(hub);
  }
  for (const s of [-1, 1])
    flare(
      group,
      trafficGlow,
      s * (bmw ? 0.73 : 0.76),
      bmw ? 0.86 : 0.9,
      group.userData.length * (bmw ? 0.498 : 0.473),
      1.27,
      0.56,
    );
  batchBody(car);
  addDistantCar(group, car, hubs);
  group.userData.ready = true;
}

function populate(type, model) {
  for (const g of traffic.filter((v) => v.userData.type === type))
    assembleCar(g, model, g.userData.paint);
}
const fleetLoading = [];
let ferrariSource;
for (const [type, id] of [
  ["m5", "bmwData"],
  ["italia", "ferrariData"],
]) {
  const source = loadCarModel(id);
  if (type === "italia") ferrariSource = source;
  fleetLoading.push(source
    .then(({ scene: model }) => populate(type, model))
    .catch((e) => {
      console.warn("Không tải được xe", type, e);
      if (cars[0].object)
        for (const g of traffic.filter((v) => v.userData.type === type)) {
          g.userData.type = "aventador";
          assembleCar(g, cars[0].object, g.userData.paint);
        }
    }));
}
function detailTruck(g) {
  const semi = g.userData.type === "container",
    end = semi ? 7.59 : 4.61;
  groundShadow(g, 2.8, g.userData.length);
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.47, semi ? 2.77 : 2.68),
    new THREE.MeshStandardMaterial({
      map: freightMap,
      roughness: 0.57,
      color: semi ? 0x97bcd7 : 0xffffff,
    }),
  );
  panel.position.set(0, semi ? 2.33 : 2.14, end);
  g.add(panel);
  for (const side of [-1, 1]) {
    const cab = semi ? -6.05 : -3.38;
    // Gương, cửa kính, bậc lên xuống và thanh gia cường thùng xe.
    box(g,0x212735,side*1.29,2.34,cab-.64,.28,.07,.08);
    box(g,0x161a25,side*1.425,2.18,cab-.63,.14,.49,.24);
    box(g,0x8294a4,side*1.425,2.18,cab-.5,.112,.41,.024);
    box(g,0x172437,side*1.226,semi?2.42:2.1,cab,.04,.81,1.49);
    box(g,0x788392,side*1.212,.55,cab+.72,.19,.12,.82);
    const bodyZ = semi?1.46:1.17, bodyLength = semi?12:6.55;
    for (const y of [1.02,semi?3.7:3.45])
      box(g,0x687380,side*1.265,y,bodyZ,.047,.07,bodyLength);
    if (!semi) for(let i=1;i<7;i++)
      box(g,0xbfc1bd,side*1.251,2.32,bodyZ-3.25+i*.93,.026,2.14,.028);
    box(g,0x171c26,side*1.01,.48,end-.31,.47,.64,.088);
    box(g,0xa1acb6,side*.94,.79,end+.051,.56,.05,.05);
    box(g, 0x161d23, side * 0.92, 0.515, end, 0.64, 0.27, 0.13);
    for (let j = 0; j < 3; j++)
      box(
        g,
        j === 2 ? "#ff9b31" : "#ff1d11",
        side * (0.725 + 0.188 * j),
        0.515,
        end + 0.072,
        0.17,
        0.12,
        0.027,
      );
    flare(g, trafficGlow, side * 0.85, 0.52, end + 0.1, 1.1, 0.55);
    box(g, 0x242831, side * 1.02, 0.34, end - 0.49, 0.43, 0.54, 0.07);
    for (let j = 0; j < 5; j++)
      box(
        g,
        "#ffab31",
        side * 1.265,
        0.92,
        end - 0.35 - j * (semi ? 2.66 : 1.45),
        0.03,
        0.063,
        0.165,
      );
  }
  box(g, 0x2a3036, 0, 0.55, end, 1.11, 0.33, 0.12);
  const plate = document.createElement("canvas");
  plate.width = 256;
  plate.height = 72;
  const pen = plate.getContext("2d");
  pen.fillStyle = "#e6cea0";
  pen.fillRect(0,0,256,72);
  pen.fillStyle = "#141b21";
  pen.font = "bold 50px monospace";
  pen.textAlign = "center";
  pen.fillText(semi ? "CV 205" : "CV 109",128,55);
  const map = new THREE.CanvasTexture(plate);
  map.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.57,.16),new THREE.MeshBasicMaterial({map}));
  label.position.set(0,.55,end+.09);
  g.add(label);
}
const freightMap = new THREE.TextureLoader().load(
  "data:image/png;base64,@@freight.png@@",
);
freightMap.colorSpace = THREE.SRGBColorSpace;
freightMap.anisotropy = 8;
traffic.filter((v) => v.userData.ready).forEach(detailTruck);

// Các tấm gân và đinh tán trên xe tải dùng chung hình học.
for (const truck of traffic.filter((g) =>
  ["container", "truck"].includes(g.userData.type),
)) {
  const panels = new Map();
  for (const mesh of truck.children) {
    if (mesh.geometry !== cube) continue;
    if (!panels.has(mesh.material)) panels.set(mesh.material, []);
    panels.get(mesh.material).push(mesh);
  }
  for (const [material, parts] of panels) {
    if (parts.length < 2) continue;
    const pack = new THREE.InstancedMesh(cube, material, parts.length);
    parts.forEach((part, i) => {
      part.updateMatrix();
      pack.setMatrixAt(i, part.matrix);
      part.removeFromParent();
    });
    pack.castShadow = true;
    truck.add(pack);
  }
}

// Ở xa chỉ cần đường bao, kính, bánh và đèn. Không thay đổi hộp va chạm.
const distantCars = new WeakMap();
function addDistantCar(group, car, hubs) {
  if (deck) return;
  const proxy = new THREE.Group();
  const { type, length, width, paint } = group.userData;
  const sedan = type === "m5";
  const w = width / 2, d = length / 2, h = sedan ? 1.45 : 1.2;
  const skin = hull(proxy, paint, [
    [-d, w*.91, .58, .21], [-d*.62, w, .78, .16],
    [d*.66,w,sedan ? 1.02 : .89,.16], [d,w*.95,sedan ? .98 : .88,.21],
  ]);
  car.traverse(o => { if (fleetPaints.has(o.material)) skin.material = o.material; });
  hull(proxy, 0x203143, [
    [-d*.62, w*.9, .77, .65], [-.51, w*.77, h, .65],
    [.72,w*.76,h,.65], [d*.71,w*.89,sedan ? 1.02 : .86,.65],
  ]);
  box(proxy, paint, 0, h, .12, w*1.46, .06, 1.22);
  for (const side of [-1,1]) {
    box(proxy, "#ff331c", side*w*.7, sedan ? .84 : .74, d+.01, .44, .11, .04);
    for (const axle of [-1,1])
      box(proxy, 0x141419, side*(w-.13), .26, axle*d*.6, .27, .52, .58);
  }
  box(proxy, 0x131622, 0, .34, d+.01, w*1.78, .21, .04);
  box(proxy, "#edd69d", 0, .51, d+.02, .46, .13, .03);
  proxy.visible = false;
  group.add(proxy);
  distantCars.set(group, { proxy, full: [car, ...hubs] });
}
function trafficDetail(group, ahead) {
  const model = distantCars.get(group);
  if (!model) return;
  // Xe thể thao có lưới dày hơn sedan. Hai ngưỡng tránh nhấp nháy khi bám đuôi.
  const cutoff = group.userData.type === "m5" ? 50 : 36;
  const far = ahead > cutoff + (model.proxy.visible ? 0 : 5) || ahead < -18;
  if (model.proxy.visible === far) return;
  model.proxy.visible = far;
  for (const mesh of model.full) mesh.visible = !far;
}
