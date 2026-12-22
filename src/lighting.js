// Màu trời và đèn thay đổi theo giờ máy hoặc lựa chọn ngày, đêm.
const ambient = scene.children.find((obj) => obj.isHemisphereLight);
const dayTint = new THREE.Color(),
  fogTint = new THREE.Color();
function skyTime(date = new Date(), finale = false) {
  if (!deck && lighting === "dusk" && !finale) {
    // Từ vạch xuất phát lúc 17:49 tới chân tháp lúc 18:08.
    const fraction = (level - 1 + dist / finishLine()) / 5;
    date.setHours(17, 49, Math.round(1140 * fraction));
  }
  if(deck) date.setHours(17,49+Math.round(page*19/14),0);
  const hour =
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const elevation = Math.cos(((hour - 12) * Math.PI) / 12);
  const choice = deck ? (page === 12 ? "night" : "auto") : finale || lighting === "dusk" ? "auto" : lighting;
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
  const { hour, choice, day, dusk, elevation } = skyTime(date, mode === 'end' && !!date);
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
  skyline.material.uniforms.twilight.value = dusk;
  light.position.set(
    choice === "day" ? 19 : Math.sin(((hour - 12) * Math.PI) / 12) * 29,
    choice === "day" ? 26 : Math.max(7.5, elevation * 33),
    -19,
  );
  const sunlight = THREE.MathUtils.smoothstep(day, .045, .135) *
    (1 - THREE.MathUtils.smoothstep(tunnel, 0, .96));
  light.intensity = (0.11 + day * 2.8 + dusk * 0.86) * sunlight;
  renderer.shadowMap.autoUpdate = mode !== "paused" && sunlight > 0;
  roadLight.value.set(day, dusk, tunnel);
  paintLight.value.set(dist, tunnel, 1-day, dusk);
  bay.material.uniforms.dusk.value = dusk;
  light.color.copy(dayTint).lerp(tint.set(0xffb282), dusk * 0.48);
  ambient.intensity = 0.42 + day * 0.84 + tunnel * 0.19;
  ambient.color.copy(dayTint).lerp(tint.set(0xb4d3ff), 0.48 + dusk * 0.32);
  ambient.groundColor.set(0x59617b).lerp(tint.set(0xa69989),day);
  scene.fog.near = 34 + day * 12 - 11 * tunnel;
  scene.fog.color.lerp(fogTint.set(0x172340), (1 - day) * (1 - tunnel));
  scene.fog.color.lerp(fogTint.set(0xec9892), dusk * 0.44 * (1 - tunnel));
  mats
    .get("#ffe4a2")
    .color.set(0xffdd85)
    .multiplyScalar(1.45 - day * 1.15);

  towerMat.color.copy(dayTint).lerp(tint.set(0xffffff), 0.18);
  const reflections = (0.33 + day * 0.82 + dusk * 0.22) * (1 - 0.39 * tunnel);
  for (const m of cars[selected].materials || paints) m.envMapIntensity = reflections;
  for (const m of fleetPaints) m.envMapIntensity = reflections * 0.86;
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
  left: -18,
  right: 18,
  top: 12,
  bottom: -12,
  near: 0.1,
  far: 85,
});
scene.add(light.target);
light.target.position.z = -5;
light.shadow.camera.updateProjectionMatrix();
light.shadow.normalBias = 0.022;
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
    toneMapped: false,
  });
}
const roadLight = { value: new THREE.Vector3() };
const paintLight = { value: new THREE.Vector4() };
const fleetPaints = new Set();
const trafficGlow = luminous(0xff2108);
const bulbs = luminous(0xffc37d),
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
  flare(p.g, bulbs, x, 6.2, 0, 6.6, 5.1);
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
  bulbs.opacity = night * 0.88;
  const braking = gesture === "Phanh" || keys.has("ArrowDown");
  const dark = Math.max(night, roadLight.value.z);
  rear.opacity = braking ? 0.94 : 0.22 + 0.48 * dark;
  if (cars[selected].strips) for (const strip of cars[selected].strips) strip.opacity = rear.opacity;
  trafficGlow.opacity = 0.19 + 0.53 * dark;
  for (const m of cars[selected].tailLamps || [])
    m.emissiveIntensity = braking ? 4.6 : 0.65 + 1.35 * dark;
  if (cars[selected].rearBrake) cars[selected].rearBrake.value = braking ? 3.8 : .32 + dark * .52;
  updateTailSpill(dark, braking);
  white.opacity = Math.min(lit, 1);
  updateStreetLights(night);
  for (const spot of lowBeams) {
    spot.intensity = lit * 265;
    spot.position.x =
      player.position.x +
      Math.sign(spot.position.x - spot.userData.lastX || spot.position.x) * 0.8;
    spot.userData.lastX = player.position.x;
    spot.target.position.x = player.position.x + center(15) - 10*Math.sin(player.rotation.y) + Math.sign(spot.position.x-player.position.x)*1.25;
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
  asphalt.material.roughness = 0.62 + 0.15 * day - 0.12 * roadLight.value.z;
  asphalt.material.color.setScalar(0.175 + day * 0.34);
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
    pool.material.opacity = tunnel ? 0.12 : 0.28 * night;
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

// Các vệt cao su nằm theo làn, chạy cùng UV mặt đường ngay cả khi vào cua.
// Tách độ nhám bề mặt khỏi phản xạ kéo dài của dải đèn trên trần hầm.
asphalt.material.onBeforeCompile = shader => {
  shader.uniforms.roadLight = roadLight;
  shader.fragmentShader = "uniform vec3 roadLight;\n" + shader.fragmentShader
    .replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float crossRoad = (vMapUv.x - 1.0) * 6.5;
      float alongRoad = vMapUv.y * 8.0 - 81.0;
      float trackOffset = abs(mod(crossRoad + 2.1,4.2)-2.1);
      float gravel = texture2D(map,vMapUv*vec2(2.76,2.28)+vec2(.32,.76)).g;
      float wear = texture2D(map,vMapUv*vec2(1.22,.147)).r;
      float rut = 1.0-smoothstep(.08,.51,abs(trackOffset-.84+.045*sin(alongRoad*.46)));
      float edge = smoothstep(5.65,6.5,abs(crossRoad));
      float micro = clamp(gravel*3.5,.24,1.2);
      diffuseColor.rgb *= vec3(.92,.95,1.) * (.91 + micro*.21 + wear*.33 - rut*.21 - edge*.42);
      roughnessFactor = clamp(roughnessFactor + (micro-.6)*.15 - rut*.102,.38,.85);
    `)
    .replace("#include <opaque_fragment>", `
      float crackCell = mod(alongRoad+2.1,51.);
      float split = abs(crossRoad+2.85+.12*sin(alongRoad*3.)+.3*(gravel-.2));
      float tar = (1.-smoothstep(.015,.049+fwidth(split),split))*(1.-smoothstep(4.,8.,crackCell));
      outgoingLight *= 1.-.39*tar;
      float grazing = 1.0 - abs(normalize(vViewPosition).y);
      float glint = grazing*grazing * micro * (0.13+wear);
      float tunnel = roadLight.z;
      float laneLight = 1.0-smoothstep(.05,1.16,abs(abs(crossRoad)-3.94));
      float lum = .42+.58*smoothstep(.2,1.,cos(alongRoad*.628));
      outgoingLight += glint * mix(vec3(.13,.061,.047)*roadLight.y,
          vec3(.36,.28,.18)*(.15+laneLight*lum), tunnel);
      #include <opaque_fragment>
    `);
};

// Ánh đèn hậu hắt xuống mặt đường, không cần thêm lượt vẽ toàn màn hình.
const tailSpill = new THREE.Group();
const spillMaterial = new THREE.MeshBasicMaterial({
  map: bloom, color: 0xff2109, transparent: true, opacity: 0,
  blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
});
for (const side of [-1,1]) {
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1.95,3.9), spillMaterial);
  spot.position.x = side * .6;
  spot.rotation.x = -Math.PI/2;
  spot.renderOrder = 2;
  tailSpill.add(spot);
}
scene.add(tailSpill);
function updateTailSpill(dark, braking) {
  const rearZ = selected === 0 ? 1.8 : 2.23;
  tailSpill.visible = player.visible && (mode === "race" || mode === "paused") && viewIndex === 0;
  tailSpill.position.set(player.position.x + Math.sin(player.rotation.y)*rearZ, .039, rearZ + .2);
  tailSpill.rotation.y = player.rotation.y;
  spillMaterial.opacity = braking ? .62 : .045 + dark * .21;
  // Giữ bóng tiếp xúc sát đường khi xe nghiêng.
  const patch = cars[selected].contact;
  if (patch?.parent === player) patch.rotation.set(-Math.PI/2-player.rotation.x, 0, -player.rotation.z, "ZXY");
}
