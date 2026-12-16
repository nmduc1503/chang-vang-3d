// Màu trời và đèn thay đổi theo giờ máy hoặc lựa chọn ngày, đêm.
const ambient = scene.children.find((obj) => obj.isHemisphereLight);
const dayTint = new THREE.Color(),
  fogTint = new THREE.Color();
function daylight(date = new Date()) {
  const hour =
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const elevation = Math.cos(((hour - 12) * Math.PI) / 12);
  const choice = deck ? (page === 6 ? "night" : "day") : lighting;
  const day =
    choice === "auto"
      ? THREE.MathUtils.smoothstep(elevation, -0.19, 0.39)
      : Number(choice === "day");
  const dusk =
    choice === "auto"
      ? 1 - THREE.MathUtils.smoothstep(Math.abs(elevation), 0, 0.48)
      : 0;
  const tunnel =
    zone(dist) === 3
      ? Math.min(1, (dist % 500) / 25, (500 - (dist % 500)) / 25)
      : 0;
  dayTint
    .set(0x465280)
    .lerp(tint.set(0xfff7ee), day)
    .lerp(tint.set(0xff9d72), dusk * 0.6);
  skyline.material.color.copy(dayTint);
  light.position.set(
    Math.sin(((hour - 12) * Math.PI) / 12) * 29,
    Math.max(2, elevation * 33),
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
  for (const m of paints) m.envMapIntensity = 0.36 + day * 0.68;
  return day;
}

const pedestrianKeys = ["emma"];
const asphalt = scene.children.find((o) => o.material?.map === pavement);
asphalt.material = new THREE.MeshStandardMaterial({
  map: pavement,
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
const pools = [];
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
  pools.push(pool);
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
  const lit = inside ? 1 : night;
  bulbs.opacity = night;
  rear.opacity = 0.32 + 0.61 * lit;
  white.opacity = lit;
  for (const pool of pools) pool.material.opacity = 0.64 * night;
  for (const p of palms) p.g.visible = zone(dist - p.g.position.z) !== 3;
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
      ? night * 90 * Math.max(0, 1 - Math.abs(p.g.position.z) / 13)
      : 0;
    if (p)
      l.position.set(p.g.position.x - Math.sign(p.x) * 2, 5.9, p.g.position.z);
  });
  asphalt.material.roughness = 0.53 + day * 0.32;
  asphalt.material.color.setScalar(0.22 + day * 0.39);
  mats.get("#47444b").color.multiplyScalar(0.21 + day * 0.79);
  towerMat.color.set(0x495676).lerp(tint.set(0xfff9f4), day);
  towerMat.map.needsUpdate = false;
  skyline.material.color.multiplyScalar(0.37 + 0.63 * day);
  for (const { body, mixer, i } of walkers) {
    if (mode !== "paused") mixer.update(dt);
    const d =
      ((i * 22 + clock * (i % 2 ? -1.25 : 1.25) - (dist % 90) + 90000 + 57) %
        90) -
      20;
    body.visible = zone(dist + d) === 0 && d > -12 && d < 65;
    body.position.set(center(d) + (i % 2 ? 1 : -1) * (10.7 + i * 0.46), 0, -d);
  }
}
