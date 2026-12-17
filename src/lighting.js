// Màu trời và đèn thay đổi theo giờ máy hoặc lựa chọn ngày, đêm.
const ambient = scene.children.find((obj) => obj.isHemisphereLight);
const dayTint = new THREE.Color(),
  fogTint = new THREE.Color();
function skyTime(date = new Date()) {
  const hour =
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const elevation = Math.cos(((hour - 12) * Math.PI) / 12);
  const choice = deck ? (page === 12 ? "night" : "day") : lighting;
  const day =
    choice === "auto"
      ? THREE.MathUtils.smoothstep(elevation, -0.19, 0.39)
      : Number(choice === "day");
  const dusk =
    choice === "auto"
      ? 1 - THREE.MathUtils.smoothstep(Math.abs(elevation), 0, 0.48)
      : 0;
  return { hour, choice, day, dusk, elevation };
}
function daylight(date) {
  const { hour, choice, day, dusk, elevation } = skyTime(date);
  const tunnel = tunnelFactor();
  bay.material.uniforms.day.value = day;
  for (const mat of shops) {
    mat.emissiveIntensity = 0.13 + 0.27 * (1 - day);
    mat.color.setScalar(0.26 + day * 0.52);
  }
  dayTint
    .set(0x465280)
    .lerp(tint.set(0xfff7ee), day)
    .lerp(tint.set(0xff9d72), dusk * 0.6);
  skyline.material.uniforms.sun.value = day;
  light.position.set(
    choice === "day" ? 19 : Math.sin(((hour - 12) * Math.PI) / 12) * 29,
    choice === "day" ? 26 : Math.max(2, elevation * 33),
    -14,
  );
  light.intensity = (0.14 + day * 2.8) * (1 - 0.91 * tunnel);
  light.color.copy(dayTint);
  ambient.intensity = 0.44 + day * 0.96;
  ambient.color.copy(dayTint).lerp(tint.set(0xcadfff), 0.45);
  scene.fog.color.lerp(fogTint.set(0x172340), (1 - day) * (1 - tunnel));
  mats
    .get("#ffe4a2")
    .color.set(0xffdd85)
    .multiplyScalar(1.45 - day * 1.15);

  towerMat.color.copy(dayTint).lerp(tint.set(0xffffff), 0.18);
  for (const m of cars[selected].materials || paints)
    m.envMapIntensity = (0.29 + day * 0.8) * (1 - 0.78 * tunnel);
  return day;
}

const pedestrianKeys = ["emma"];
const asphalt = scene.children.find((o) => o.material?.map === pavement);
asphalt.material = new THREE.MeshStandardMaterial({
  map: pavement,
  bumpMap: pavement,
  bumpScale: 0.011,
  roughness: 0.79,
  metalness: 0.04,
  side: THREE.DoubleSide,
});
asphalt.geometry.computeVertexNormals();
const normals = asphalt.geometry.attributes.normal;
for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
light.castShadow = true;
light.shadow.mapSize.set(1024, 1024);
Object.assign(light.shadow.camera, {
  left: -13,
  right: 13,
  top: 14,
  bottom: -14,
  near: 0.1,
  far: 85,
});
light.shadow.normalBias = 0.035;
light.shadow.bias = -0.0004;
asphalt.receiveShadow = true;
for (const vehicle of traffic)
  vehicle.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
const glow = document.createElement("canvas");
glow.width = glow.height = 128;
const gc = glow.getContext("2d"),
  halo = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [k, c] of [
  [0, "#fff"],
  [0.065, "#ffffffe5"],
  [0.18, "#ffffff60"],
  [0.55, "#ffffff12"],
  [1, "#ffffff00"],
])
  halo.addColorStop(k, c);
gc.fillStyle = halo;
gc.fillRect(0, 0, 128, 128);
const bloom = new THREE.CanvasTexture(glow);
function luminous(color) {
  return new THREE.SpriteMaterial({
    color,
    map: bloom,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
const bulbs = luminous(0xffcc72),
  rear = luminous(0xff190b),
  white = luminous(0xceebff);
function flare(g, mat, x, y, z, w, h) {
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y, z);
  sprite.scale.set(w, h, 1);
  g.add(sprite);
}

for (const p of palms) {
  const x = -Math.sign(p.x) * 1.7;
  flare(p.g, bulbs, x, 6.2, 0, 4.6, 3.8);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 17),
    new THREE.MeshBasicMaterial({
      map: bloom,
      color: 0xffb35b,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-p.x + Math.sign(p.x) * 4, 0.034, 0);
  p.g.add(pool);
  p.pool = pool;
  p.glow = p.g.children[6];
}
const lowBeams = [];
for (const s of [-1, 1]) {
  const spot = new THREE.SpotLight(0xd2edff, 0, 58, 0.42, 0.62, 1.35);
  spot.position.set(s * 0.8, 0.72, -2.05);
  spot.target.position.set(s * 1.4, -0.48, -15);
  scene.add(spot, spot.target);
  lowBeams.push(spot);
}
const lights = [
  new THREE.PointLight(0xffbb73, 0, 16),
  new THREE.PointLight(0xffc990, 0, 16),
];
scene.add(...lights);
const walkers = [];
for (const [index, key] of pedestrianKeys.entries()) {
  new GLTFLoader().parse(
    decode(key).buffer,
    "",
    (asset) => {
      const body = asset.scene;
      const mixer = new THREE.AnimationMixer(body);
      const clip = asset.animations[0];
      for (const track of clip.tracks) {
        if (!track.name.endsWith("Hips.position")) continue;
        for (let k = 0; k < track.values.length; k += 3) {
          track.values[k] = 0;
          track.values[k + 2] = 0;
        }
      }
      mixer.clipAction(clip).play();
      mixer.update(0.01);
      body.updateMatrixWorld(true);
      body.traverse((obj) => {
        if (obj.isSkinnedMesh) {
          obj.skeleton.update();
          obj.castShadow = true;
          obj.frustumCulled = false;
        }
      });
      const bounds = new THREE.Box3().setFromObject(body, true);
      const height = bounds.max.y - bounds.min.y;
      const scale = (index === 0 ? 1.68 : 1.79) / height;
      if (!Number.isFinite(scale) || scale <= 0) return;
      const pivot = new THREE.Group();
      pivot.add(body);
      pivot.scale.setScalar(scale);
      body.position.y = -bounds.min.y;
      pivot.rotation.y = index === 0 ? Math.PI : 0;
      scene.add(pivot);
      walkers.push({ body: pivot, mixer, i: index });
    },
    console.error,
  );
}
function illuminate(day, dt) {
  const night = 1 - day,
    inside = zone(dist) === 3;
  const lit = flashing() ? 2.6 : inside ? 1 : night;
  bulbs.opacity = night;
  rear.opacity =
    gesture === "Phanh" || keys.has("ArrowDown") ? 1 : 0.18 + 0.33 * night;
  white.opacity = Math.min(lit, 1);
  updateStreetLights(night);
  for (const spot of lowBeams) {
    spot.intensity = lit * 330;
    spot.position.x =
      player.position.x +
      Math.sign(spot.position.x - spot.userData.lastX || spot.position.x) * 0.8;
    spot.userData.lastX = player.position.x;
    spot.target.position.x = player.position.x + center(15);
  }
  const nearby = palms
    .filter((p) => p.g.visible)
    .sort((a, b) => Math.abs(a.g.position.z) - Math.abs(b.g.position.z));
  lights.forEach((l, i) => {
    const p = nearby[i];
    l.intensity = p
      ? (inside ? 55 : night * 90) *
        Math.max(0, 1 - Math.abs(p.g.position.z) / 13)
      : 0;
    if (p)
      l.position.set(p.g.position.x - Math.sign(p.x) * 2, 5.9, p.g.position.z);
  });
  for (const k of ["#909199", "#ebe1d2", "#666873", "#56565c", "#f3efdd"]) {
    mats
      .get(k)
      ?.color.set(k)
      .multiplyScalar(0.18 + 0.82 * day * (1 - 0.78 * tunnelFactor()));
  }
  asphalt.material.roughness = inside ? 0.48 : 0.53 + day * 0.32;
  asphalt.material.color.setScalar(0.22 + day * 0.39);
  mats.get("#47444b").color.multiplyScalar(0.21 + day * 0.79);
  towerMat.color.set(0x495676).lerp(tint.set(0xfff9f4), day);
  towerMat.emissiveIntensity = 0.04 + night * 1.26;

  for (const { body, mixer, i } of walkers) {
    const d =
      ((i * 22 + clock * (i % 2 ? -1.25 : 1.25) - (dist % 90) + 90000 + 57) %
        90) -
      20;
    body.visible = zone(dist + d) === 0 && d > -12 && d < 65;
    if (body.visible && mode !== "paused") mixer.update(dt);
    body.position.set(center(d) + (i % 2 ? 1 : -1) * (10.7 + i * 0.46), 0, -d);
  }
}

// Mỗi loại chi tiết của 36 cột đèn dùng chung một lệnh vẽ.
const lampBatches = palms[0].g.children.slice(0, 6).map((part, index) => {
  const instances = new THREE.InstancedMesh(
    part.geometry,
    part.material,
    palms.length,
  );
  instances.frustumCulled = false;
  scene.add(instances);
  const pieces = palms.map(({ g }) => {
    const piece = g.children[index];
    piece.visible = false;
    piece.updateMatrix();
    return piece.matrix;
  });
  return { instances, pieces };
});
const lampTransform = new THREE.Matrix4();
function updateStreetLights(night) {
  for (const { instances } of lampBatches) instances.count = 0;
  palms.forEach(({ g }, i) => {
    const { glow, pool } = palms[i];
    const tunnel = zone(dist - g.position.z) === 3;
    g.visible = true;
    glow.visible = !tunnel && night > 0.01 && g.position.z > -110;
    pool.visible = (tunnel || night > 0.015) && Math.abs(g.position.z) < 55;
    pool.material.opacity = tunnel ? 0.44 : 0.64 * night;
    if (tunnel) return;
    if (g.position.z < -156 || g.position.z > (viewIndex === 1 ? 65 : 12))
      return;
    for (const { instances, pieces } of lampBatches) {
      lampTransform.copy(pieces[i]);
      lampTransform.elements[12] += g.position.x;
      lampTransform.elements[14] += g.position.z;
      instances.setMatrixAt(instances.count++, lampTransform);
    }
  });
  for (const { instances } of lampBatches)
    instances.instanceMatrix.needsUpdate = true;
}
