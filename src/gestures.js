// Dùng cảnh riêng để minh họa các ngón tay bằng khớp của mô hình WebXR.
const guide = new THREE.Scene(),
  lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 8);
lens.position.z = 2;
guide.add(new THREE.HemisphereLight(0xfffaff, 0x6091ba, 1.6));
const keyLight = new THREE.DirectionalLight(0xffddaf, 2.5);
keyLight.position.set(2, 3, 4);
guide.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x55cfff, 3);
rimLight.position.set(-2, 0, -2);
guide.add(rimLight);
const wrist = new THREE.Group();
guide.add(wrist);
const tipMarker = part(
  wrist,
  new THREE.SphereGeometry(0.005, 24, 16),
  "#ffb03d",
);
const bones = [],
  origin = [];
if (deck)
  new GLTFLoader().parse(decode("rigData").buffer, "", (asset) => {
    const model = asset.scene;
    wrist.add(model);
    model.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.material = new THREE.MeshStandardMaterial({
          color: 0xd5e0ee,
          roughness: 0.38,
          metalness: 0.19,
        });
        o.frustumCulled = false;
        bones.push(...o.skeleton.bones);
      }
    });
    for (const b of bones)
      origin.push({ p: b.position.clone(), q: b.quaternion.clone() });
  });
function handDemo() {
  const pose = deck && pages[page][6];
  const active = !!pose;
  document.body.classList.toggle("guide", active);
  if (!active || !bones.length) return false;
  const wave = Math.sin(clock * 1.25),
    bend = 0.88 + 0.12 * Math.sin(clock * 2);
  for (let i = 0; i < bones.length; i++) {
    bones[i].position.copy(origin[i].p);
    bones[i].quaternion.copy(origin[i].q);
  }
  const axis = new THREE.Vector3(0, 0, 1);
  function curl(start, amount) {
    let q = new THREE.Quaternion();
    for (let j = 0; j < 4; j++) {
      const k = start + j;
      if (j)
        bones[k].position
          .copy(origin[k].p)
          .sub(origin[k - 1].p)
          .applyQuaternion(q)
          .add(bones[k - 1].position);
      q.setFromAxisAngle(axis, -amount * [1.23, 2.74, 3.37, 3.37][j]);
      bones[k].quaternion.copy(origin[k].q).premultiply(q);
    }
  }
  if (pose === 2 || pose === 3 || pose === 4) {
    for (const k of [11, 16, 21])
      if (pose === 2 || (pose === 3 && k !== 11)) curl(k, bend);
  }
  if (pose === 6) {
    curl(21, bend);
    const delta = bones[16].position.clone().sub(bones[4].position);
    for (let i = 2; i <= 4; i++)
      bones[i].position.addScaledVector(delta, (i - 1) * 0.32);
  }
  if (pose === 4) {
    curl(6, 0.5 + 0.09 * wave);
    const delta = bones[9].position.clone().sub(bones[4].position);
    for (let i = 2; i <= 4; i++)
      bones[i].position.addScaledVector(
        delta,
        ((i - 1) / 3) * (0.82 + 0.18 * wave),
      );
  }
  tipMarker.material.depthTest = false;
  tipMarker.renderOrder = 50;
  tipMarker.position.copy(bones[9].position);
  tipMarker.visible = pose !== 5 && pose !== 6;
  lens.left = -1;
  lens.right = 1;
  lens.updateProjectionMatrix();
  wrist.scale.setScalar(7.3);
  wrist.position.set(pose === 2 ? 0.22 * wave : 0, -0.19, 0);
  wrist.rotation.set(
    0,
    (pose === 4 ? -2.49 : -1.35) + 0.16 * Math.sin(clock * 0.9),
    Math.PI,
    "YXZ",
  );
  renderer.autoClear = false;
  renderer.setViewport(1540, 685, 310, 310);
  renderer.setScissor(1540, 685, 310, 310);
  renderer.setScissorTest(true);
  renderer.setClearColor(0x0a1320);
  renderer.clear();
  renderer.render(guide, lens);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, 1920, 1080);
  renderer.autoClear = true;
  return true;
}
