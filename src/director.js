// Tái sử dụng ba xe đã nạp. Trang gara tự luân phiên, các trang khác đổi theo số trang.
const deckBeacon = deck ? makeTower() : null;
function deckModelIndex() {
  return page === 3 && !reducedMotion.matches ? Math.floor(clock / 4) % 3 : page % 3;
}
function deckCar() {
  if (!deck) return;
  const id = deckModelIndex(), car = cars[id];
  if (!car.parts) return;
  if (selected !== id) {
    for (const part of cars[selected].parts) part.removeFromParent();
    selected = id;
    for (const part of car.parts) player.add(part);
    fitDriver();
  }
  by("deckVehicle").textContent = car.make + " " + car.name + "   /   " + car.engine;
  by("detail").querySelectorAll(".deckModel").forEach((line,i) =>
    line.classList.toggle("chosen", i === id));
  if (page === 3 && !reducedMotion.matches) {
    const screen = renderer.domElement;
    screen.animate([{opacity:.62},{opacity:1}],{duration:230});
  }
}
// Đường đua minh hoạ chạy trong một vùng nhỏ cùng khung WebGL với cử chỉ tay.
function film(dt) {
  const pose = pages[page][6];
  if (page === 3 && window.raceWarm && selected !== deckModelIndex()) deckCar();
  if (pose) handDemo();
  else document.body.classList.remove("guide");
  const n = pose ? (pose === 6 && Math.floor(clock / 3) % 2 ? 1 : 2) : pages[page][3],
    lane = page === 2;
  deckBeacon.tower.visible = page === 14;
  if (page === 14) {
    deckBeacon.tower.position.set(14, -1, -48);
    deckBeacon.pivot.rotation.y = clock;
    deckBeacon.lamp.opacity = .65 + Math.max(0,Math.cos(clock)) ** 12;
  }
  const phase = clock * 1.25;
  // Giữ máy trên đường và cho xe chuyển giữa hai làn, vượt rồi trở về.
  const t = clock % 8;
  const ease = (time) => THREE.MathUtils.smootherstep(time, 0, 1);
  const laneX = (time) =>
    -4.2 * (ease((time - 0.75) / 1.6) - ease((time - 5.3) / 1.6));
  const x = lane ? laneX(t) : pose === 2 ? 3.6 * Math.sin(clock * 1.25) : 0;
  steering = lane
    ? (laneX(t + 0.01) - laneX(t - 0.01)) / 0.1
    : pose === 2 ? .8 * Math.cos(clock * 1.25) : 0.045 * Math.sin(clock * 1.7);
  player.position.set(x, 0, 0);
  player.rotation.set(0, -steering * 0.055, -steering * 0.015);
  velocity = pages[page][5];
  boost = pose === 5;
  nitro = 100;
  // Tích phân tốc độ minh hoạ để quãng đường không giật lùi khi giảm ga.
  const gain = pose === 3 ? 16 : pose === 4 ? -5 : 0;
  dist = pages[page][4] + velocity * clock + gain * (clock - Math.sin(clock * 1.2) / 1.2);
  velocity += gain * (1 - Math.cos(clock * 1.2));
  if (page === 14) dist = 550 + (dist - 550) % 175;
  if (page === 11) dist = 275 + (dist - 275) % 210;
  if (page === 12) dist = 1010 + (dist - 1010) % 215;
  if (pose === 3) by("simKey").textContent = Math.round(velocity * 3.6) + " km/h   ·   ↑";
  if (pose === 4) by("simKey").textContent = Math.round(velocity * 3.6) + " km/h   ·   ↓";

  const lead = lane && traffic.find(v => v.userData.type === "m5" && v.userData.ready);
  traffic.forEach((v, k) => {
    if (lane) {
      v.visible = v === lead;
      if (v.visible) {
        const d = (3.85 - t) * 4.15;
        v.position.set(center(d), 0, -d);
        v.rotation.y = -Math.atan(center(d + 1) - center(d));
      }
      return;
    }
    v.visible = v.userData.ready && k < (page === 13 ? 8 : page === 3 ? 0 : 4);
    const d = 19 + k * 17 - 5 * Math.sin(phase * 0.7 + k);
    v.position.set(center(d) + [0, 4.1, -4.1][k % 3], 0, -d);
    v.rotation.y = -Math.atan(center(d + 1) - center(d));
  });
  viewIndex = Number(n === 1);
  if (pose) {
    cam.clearViewOffset();
    cam.aspect = 740 / 340;
    if (!viewIndex) {
      cam.position.set(.62*x, 2.4, 6.3);
      cam.lookAt(.62*x, 1, -7);
      cam.fov = boost ? 62 : 52;
    }
    driveCamera(true);
  } else if (n === 1) {
    cam.setViewOffset(1920, 1080, -315, 0, 1920, 1080);
    driveCamera(true);
  } else if (lane) {
    // Góc thẳng đứng dưới trần hầm, trục dọc màn hình trùng hướng chạy.
    cam.position.set(-2.1, 6.15, -0.65);
    cam.rotation.set(-Math.PI / 2, 0, 0);
    cam.fov = 92;
    cam.setViewOffset(1920, 1080, -405, 0, 1920, 1080);
    driveCamera(false);
  } else {
    // Góc phương vị, độ cao, bán kính, tâm ngắm theo Y và Z, trường nhìn.
    const [angle, y, r, h, z, fov] = [
      null,
      null,
      [0, 2.28, 6.65, 0.91, -2.4, 48],
      [-1.76, 1.18, 6.8, 0.65, 0, 46],
      [1.32, 1.38, 6.8, 0.64, 0, 46],
      [0.13, 5.7, 2.9, 0.35, -0.35, 77],
      [-0.66, 0.34, 5.85, 0.69, 0, 44],
      [
        Math.PI + (page === 0 ? 0.63 : -0.55),
        page === 0 ? 1.38 : 0.72,
        5.7,
        0.62,
        0,
        45,
      ],
    ][n];
    cam.position.set(
      THREE.MathUtils.clamp(x + r * Math.sin(angle), -7.55, 7.55),
      y,
      r * Math.cos(angle),
    );
    cam.fov = fov;
    cam.setViewOffset(
      1920,
      1080,
      -390,
      n === 5 ? 25 : n === 2 ? 15 : -32,
      1920,
      1080,
    );
    cam.lookAt(x, h, z);
    driveCamera(false);
  }
  road();
  travel();
  moveWorld(dt);
  illuminate(daylight(), dt);

  if (pose === 4) {
    rear.opacity = .95;
    for (const m of cars[selected].tailLamps || []) m.emissiveIntensity = 4.6;
    if (cars[selected].rearBrake) cars[selected].rearBrake.value = 3.8;
  }
  showExhaust(dt);
  updateCabin(true);
  sound?.tick();
  if (!pose) return renderer.render(scene, cam);
  renderer.setViewport(114, 151, 740, 340);
  renderer.setScissor(114, 151, 740, 340);
  renderer.setScissorTest(true);
  try { renderer.render(scene, cam); }
  finally {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, 1920, 1080);
  }
}
