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
  eye = new THREE.Vector3();
let offset = 0,
  vertical = 0;
function frame(now) {
  sample(now);
  const dt = Math.min(0.08, (now - prevTime) / 1000);
  prevTime = now;
  clock += dt;
  const active = mode === "race" || mode === "paused",
    portrait = innerWidth / innerHeight < 0.8;
  if (mode === "race") update(dt);
  if (paint && deck)
    for (const mat of paints)
      mat.color.set(
        [
          "#ff7819",
          "#f8c047",
          "#05bbc4",
          "#ff5124",
          "#e5e7ea",
          "#ff7819",
          "#ef4a2c",
          "#ff7819",
        ][page],
      );
  const follow = 1 - Math.exp(-dt * 5);
  let tx = 0,
    ty = 0.84,
    tz = 0,
    ox = 0,
    oy = 0;
  if (active) {
    eye.set(player.position.x * 0.69, 2.72, 6.52);
    tx = player.position.x * 0.68;
    ty = 0.92;
    tz = -9;
  } else {
    const i = mode === "end" ? 5 : [0, 6, 7, 1, 2, 3, 1, 5][page];
    dist =
      mode === "end"
        ? 2000
        : [50, 545, 1060, 570, 190, 1520, 55, 1060][page] +
          clock * [9, 6, 12, 23, 19, 62, 17, 12][page];
    const [x, y, z] = views[i];
    eye.set(x + Math.sin(clock * 0.36) * 0.48, y, z);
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
      v.visible = i === 1 || i === 2 || i === 4;
      const d = i === 2 ? 20 + 29 * k - (clock % 6) * 5 : 16 + k * 18;
      v.position.set(center(d) + [0, 4.2, -4.2, 0, 4.2, -4.2, 0][k], 0, -d);
      v.rotation.y = 0;
    });
  }
  const f = now === 0 || !cam.position.length() ? 1 : follow;
  if (cam.position.z * eye.z < 0 && Math.abs(cam.position.x) < 3)
    cam.position.x = 4;
  cam.position.lerp(eye, f);
  focus.lerp(new THREE.Vector3(tx, ty, tz), f);
  offset += (ox - offset) * f;
  vertical += (oy - vertical) * f;
  cam.fov += ((portrait ? 76 : active ? (boost ? 67 : 55) : 46) - cam.fov) * f;
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    offset * innerWidth,
    vertical * innerHeight,
    innerWidth,
    innerHeight,
  );
  cam.lookAt(focus);
  road();
  travel();
  illuminate(daylight(), dt);
  sound?.tick();
  if (!handDemo()) renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  const ratio = innerWidth / innerHeight / (16 / 9);
  bg.repeat.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
  bg.offset.set((1 - bg.repeat.x) * 0.74, (1 - bg.repeat.y) * 0.42);
}
onresize = resize;
resize();
frame(0);
