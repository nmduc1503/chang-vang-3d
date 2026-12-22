// Vòng lặp chung cho game và slide. Giới hạn bước thời gian khi trình duyệt mất khung hình.
const views = [
  [3.62, 1.13, -4.38],
  [1.3, 8, 11],
  [-1.5, 4.65, 9],
  [2.4, 1.45, 5.9],
  [-4.3, 2.1, 5.4],
  [4.7, 1.6, -5.9],
  [5.55, 1.1, -1.15],
  [3.7, 2.75, 6.7],
];
const focus = new THREE.Vector3(),
  eye = new THREE.Vector3(),
  aim = new THREE.Vector3();
let offset = 0,
  vertical = 0;
// Tự điều chỉnh số điểm ảnh theo thời gian khung hình, tránh đổi liên tục.
let fastFrames=0;
let frameTotal = 0,
  frameCount = 0;
function adaptResolution(dt) {
  if(dt>0 && dt<.011)fastFrames=Math.min(90,fastFrames+1);
  frameTotal += dt;
  if (++frameCount < 120) return;
  const mean = frameTotal / frameCount;
  frameTotal = frameCount = 0;
  const current = renderer.getPixelRatio();
  const budget=fastFrames>=30 ? 1/120 : 1/60;
  const step = mean > budget*1.21 ? -.1 : mean < budget*1.018 ? .05 : 0;
  const next = THREE.MathUtils.clamp(current + step, 0.8, maxRatio());
  if (Math.abs(next - current) > 0.01) renderer.setPixelRatio(next);
}
function frame(now) {
  sample(now);
  const dt = Math.min(0.08, (now - prevTime) / 1000);
  prevTime = now;
  clock += dt;
  if(mode==="story"){storyFrame(dt);requestAnimationFrame(frame);return}
  if (mode === "menu") {
    renderStudio(dt);
    requestAnimationFrame(frame);
    return;
  }
  if (!track.paused)
    track.volume +=
      ((boost ? 0.23 : 0.38) - track.volume) * Math.min(1, dt * 4);
  if (mode === "race") {
    adaptResolution(dt);
    update(dt);
  }
  if (deck) {
    film(dt);
    requestAnimationFrame(frame);
    return;
  }
  const active = mode === "race" || mode === "paused";
  const portrait = innerWidth / innerHeight < 0.8;
  const finale = mode === "end" && level === 5 && !!by("detail").querySelector(".memory");
  approachBeacon(active, finale);
  // Giảm độ trễ khi chuyển làn, cùng tốc độ cho mắt và điểm ngắm.
  const chasing = active && viewIndex === 0 && !tuning.calm;
  const follow = 1 - Math.exp(-dt * (chasing ? 6.6 : 5));
  let tx = 0,
    ty = 0.84,
    tz = 0,
    ox = 0,
    oy = 0;
  if (active) {
    chaseTargets(eye, aim);
  } else {
    const i = mode === "end" ? 5 : pages[page][3];
    dist =
      mode === "end" ? finishLine() : pages[page][4] + clock * pages[page][5];
    const [x, y, z] = views[i];
    const sweep =
      deck && !reducedMotion.matches
        ? transitionDirection * Math.exp(-clock * 3.4)
        : 0;
    eye.set(
      x + Math.sin(clock * 0.36) * 0.48 + sweep * 2.6,
      y + Math.abs(sweep) * 1.6,
      z,
    );
    if (finale) eye.set(-2.8, 1.45, 6.1);
    ox = portrait ? 0 : -0.205;
    oy = portrait ? -0.23 : -0.075;
    if (i === 1 || i === 2) {
      tz = -4;
      ty = 0.36;
    }
    player.position.x =
      i === 2
        ? -3.9 * Math.sin((Math.min(1, (clock % 6) / 2) * Math.PI) / 2)
        : 0;
    player.rotation.set(0, 0, 0);
    traffic.forEach((v, k) => {
      v.visible = k < 5 && (i === 1 || i === 2 || i === 4);
      const d = i === 2 ? 20 + 29 * k - (clock % 6) * 5 : 16 + k * 18;
      v.position.set(center(d) + [0, 4.2, -4.2][k % 3], 0, -d);
      v.rotation.y = 0;
    });
  }
  const f =
    (deck && clock < 0.1) || now === 0 || !cam.position.length() ? 1 : follow;
  if (cam.position.z * eye.z < 0 && Math.abs(cam.position.x) < 3)
    cam.position.x = 4;
  cam.position.lerp(eye, f);
  if (!active) aim.set(tx, ty, tz);
  focus.lerp(aim, f);
  offset += (ox - offset) * f;
  vertical += (oy - vertical) * f;
  const lens = chasing && boost ? 1 - Math.exp(-dt * 8) : f;
  cam.fov += ((active ? chaseFov() : portrait ? 76 : 46) - cam.fov) * lens;
  const w = deck ? 1920 : innerWidth,
    h = deck ? 1080 : innerHeight;
  cam.setViewOffset(w, h, offset * w, vertical * h, w, h);
  cam.lookAt(focus);
  driveCamera(active);
  if (active) impactCamera();
  drivingEffects(active);
  if (active && !tuning.calm && !viewIndex) cam.rotateX(pitch*.32);
  const meters = dist;
  if (finale) dist = route().lastIndexOf(2) * 250 + 75;
  road();
  travel();
  moveWorld(dt);
  illuminate(daylight(finale ? endingLight() : undefined), dt);
  dist = meters;
  showExhaust(dt);
  sound?.tick();
  updateCabin(active);
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
function resize() {
  if (by("tuning").open) showTuning();
  if (deck) {
    const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    by("stage").style.transform = "translate(-50%,-50%) scale(" + scale + ")";
    renderer.setPixelRatio(Math.min(1.5, scale * devicePixelRatio));
    renderer.setSize(1920, 1080);
    return;
  }
  renderer.setPixelRatio(maxRatio());
  renderer.setSize(innerWidth, innerHeight);
  lastStudioFrame = "";
  const ratio = innerWidth / innerHeight / (16 / 9);
  bg.repeat.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
  bg.offset.set((1 - bg.repeat.x) * 0.74, (1 - bg.repeat.y) * 0.42);
}
onresize = resize;
resize();
frame(0);
