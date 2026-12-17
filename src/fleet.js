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
    combined.castShadow = true;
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
const contact = new THREE.MeshBasicMaterial({
  map: bloom,
  color: 0x030407,
  transparent: true,
  depthWrite: false,
  opacity: 0.95,
});
function groundShadow(g, w, d) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.9, d * 1.65),
    contact,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.037;
  g.add(shadow);
}
function assembleCar(group, source, color) {
  const car = source.clone(true);
  const bmw = group.userData.type === "m5",
    lambo = group.userData.type === "aventador";
  if (bmw) car.rotation.y = Math.PI;
  if (!lambo) centerModel(car, group.userData.length);
  const wheelsToRig = [];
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
      o.material = new THREE.MeshPhysicalMaterial({
        color,
        clearcoat: 0.94,
        metalness: 0.58,
        roughness: 0.23,
      });
    } else if (/Glass_Gray|Glass_Window/.test(name)) {
      o.material = new THREE.MeshStandardMaterial({
        color: 0x294256,
        metalness: 0.55,
        roughness: 0.16,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
    } else if (o.material.transmission) {
      o.material = o.material.clone();
      o.material.transmission = 0;
      o.material.transparent = true;
      o.material.opacity = 0.38;
    }
  });
  group.clear();
  group.add(car);
  groundShadow(group, 2, group.userData.length);
  // Tâm hình học của bánh BMW khác gốc tọa độ của tệp xuất.
  for (const o of wheelsToRig) {
    const hub = new THREE.Group();
    car.updateMatrixWorld(true);
    hub.position.copy(
      new THREE.Box3().setFromObject(o, true).getCenter(new THREE.Vector3()),
    );
    group.worldToLocal(hub.position);
    group.add(hub);
    hub.attach(o);
    movingHubs.push(hub);
  }
  for (const s of [-1, 1])
    flare(
      group,
      rear,
      s * (bmw ? 0.74 : 0.73),
      bmw ? 0.855 : 0.74,
      group.userData.length * 0.47,
      0.88,
      0.35,
    );
  batchBody(car);
  group.userData.ready = true;
}

function populate(type, model) {
  for (const g of traffic.filter((v) => v.userData.type === type))
    assembleCar(g, model, g.userData.paint);
}
let ferrariSource;
for (const [type, id] of [
  ["m5", "bmwData"],
  ["italia", "ferrariData"],
]) {
  const source = new GLTFLoader().parseAsync(decode(id).buffer, "");
  if (type === "italia") ferrariSource = source;
  source
    .then(({ scene: model }) => populate(type, model))
    .catch((e) => {
      console.warn("Không tải được xe", type, e);
      if (cars[0].object)
        for (const g of traffic.filter((v) => v.userData.type === type)) {
          g.userData.type = "aventador";
          assembleCar(g, cars[0].object, g.userData.paint);
        }
    });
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
    flare(g, rear, side * 0.85, 0.52, end + 0.1, 1.1, 0.55);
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
  box(g, "#ffe8ad", 0, 0.55, end + 0.066, 0.54, 0.15, 0.028);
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
