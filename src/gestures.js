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
if (deck) {
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;void main(){
      vec2 p=(v-vec2(.715,.515))*vec2(1.77778,1.);
      float r=length(p);
      float halo=exp(-r*r*7.);
      float a=atan(p.y,p.x);
      float arc=1.-smoothstep(.00045,.0017,abs(r-.405));
      float ticks=step(.965,cos(a*90.))*(1.-smoothstep(.006,.007,abs(r-.421)));
      vec3 c=mix(vec3(.019,.035,.061),vec3(.133,.264,.362),halo);
      c+=vec3(.21,.33,.4)*(arc*.43+ticks*.75);
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  backdrop.renderOrder = -1;
  backdrop.frustumCulled = false;
  guide.add(backdrop);
}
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
          roughness: 0.55,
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
  if (!active) return false;
  wrist.visible = !!bones.length;
  if (!wrist.visible) {
    renderer.render(guide, lens);
    return true;
  }
  const t = reducedMotion.matches ? 0 : clock;
  const wave = Math.sin(t * 1.25),
    bend = 0.88 + 0.045 * Math.sin(t * 2);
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
  if (pose === 6) curl(21, bend);
  // Gập ngón cái quanh gốc, giữ nguyên chiều dài từng đốt.
  if ([2, 3, 6].includes(pose)) {
    const q = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      pose === 6 ? 1.64 : 1.22,
    );
    for (let i = 2; i <= 4; i++) {
      bones[i].position.sub(origin[1].p).applyQuaternion(q).add(origin[1].p);
      bones[i].quaternion.premultiply(q);
    }
  }
  if (pose === 4) {
    curl(6, 0.5 + 0.035 * wave);
    const delta = bones[9].position.clone().sub(bones[4].position);
    for (let i = 2; i <= 4; i++)
      bones[i].position.addScaledVector(
        delta,
        ((i - 1) / 3) * (0.96 + 0.04 * wave),
      );
  }
  tipMarker.material.depthTest = false;
  tipMarker.renderOrder = 50;
  tipMarker.position.copy(bones[9].position);
  tipMarker.visible = pose !== 5 && pose !== 6;
  lens.left = -16 / 9;
  lens.right = 16 / 9;
  lens.updateProjectionMatrix();
  wrist.scale.setScalar(6.85);
  wrist.position.set(0.765 + (pose === 2 ? 0.23 * wave : 0), -0.15, 0);
  wrist.rotation.set(
    0,
    (pose === 4 ? -2.49 : -1.35) + 0.16 * Math.sin(t * 0.9),
    Math.PI,
    "YXZ",
  );
  renderer.setClearColor(0x08101e);
  renderer.render(guide, lens);
  return true;
}
