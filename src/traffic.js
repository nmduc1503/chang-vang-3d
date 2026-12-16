// Mỗi xe có kích thước va chạm riêng. Xe đi trước đổi làn khi gặp công trường.
const traffic = [],
  trafficRims = [];
function vehicle(type, paint, width, length, axles, radius) {
  const g = new THREE.Group();
  scene.add(g);
  traffic.push(g);
  g.userData = { type, width, length, speed: 9 };
  const dark = 0x1a202a,
    chrome = 0xbcc4ca,
    glass = 0x203445;
  box(g, dark, 0, 0.43, 0, width * 0.91, 0.32, length - 0.12);
  for (const z of axles)
    for (const s of [-1, 1]) {
      const wheel = new THREE.Group();
      wheel.position.set(s * (width * 0.5 - 0.115), radius, z);
      g.add(wheel);
      trafficRims.push(wheel);
      for (const [r, depth, c] of [
        [radius, 0.316, 0x141419],
        [radius * 0.65, 0.325, chrome],
        [radius * 0.48, 0.34, 0x333942],
      ]) {
        part(wheel, new THREE.CylinderGeometry(r, r, depth, 18), c).rotation.z =
          Math.PI / 2;
      }
      for (let j = 0; j < 3; j++)
        box(
          wheel,
          chrome,
          s * 0.18,
          0,
          0,
          0.024,
          0.054,
          radius * 1.06,
        ).rotation.x = (j * Math.PI) / 3;
    }
  if (type === "truck") {
    box(g, paint, 0, 1.53, -3.38, 2.4, 2.28, 2.25);
    box(g, glass, 0, 2.09, -3.47, 2.42, 0.82, 2.13);
    box(g, paint, 0, 2.77, -3.36, 2.46, 0.31, 2.31);
    box(g, 0xe8e2d6, 0, 2.14, 1.17, width, 2.84, 6.57);
    for (const s of [-1, 1]) {
      box(g, 0xadb4b5, s * 0.62, 2.13, 4.48, 1.19, 2.72, 0.062);
      box(g, 0xe2e4dc, s * 0.62, 2.14, 4.52, 1.11, 2.6, 0.04);
      box(g, 0x52585a, s * 0.33, 2.15, 4.57, 0.045, 2.46, 0.055);
      box(g, paint, s * 1.26, 1.53, 1.16, 0.034, 0.36, 6.58);
      for (const y of [1.05, 2.95])
        box(g, 0x65666a, s * 1.04, y, 4.57, 0.28, 0.09, 0.05);
    }
    box(g, "#ffa128", 0, 0.86, 4.57, 2.4, 0.1, 0.04);
  } else {
    const pickup = type === "pickup",
      van = type === "van",
      compact = type === "compact";
    const height = van ? 2.48 : pickup ? 1.85 : compact ? 1.6 : 1.45;
    const rear = van || compact ? length * 0.5 - 0.15 : pickup ? 0.37 : 1.42;
    const w = width / 2;
    hull(g, paint, [
      [-length / 2, w * 0.94, 0.84, 0.29],
      [-1.32, w, 1.02, 0.3],
      [1.3, w, 1.05, 0.3],
      [length / 2, w * 0.97, 0.96, 0.3],
    ]);
    hull(g, glass, [
      [-1.43, w * 0.91, 1, 0.9],
      [-0.74, w * 0.87, height, 0.94],
      [rear - 0.31, w * 0.9, height, 0.95],
      [rear, w * 0.95, 1.04, 0.94],
    ]);
    box(
      g,
      paint,
      0,
      height,
      (rear - 1.05) / 2,
      width * 0.82,
      0.08,
      rear + 0.54,
    );
    for (const s of [-1, 1]) {
      box(
        g,
        paint,
        s * w * 0.84,
        (height + 1) / 2,
        -0.04,
        0.09,
        height - 1,
        0.095,
      );
      box(g, paint, s * w, 1.15, -0.88, 0.24, 0.12, 0.18);
      if (pickup) box(g, paint, s * w * 0.93, 1.14, 1.45, 0.14, 0.34, 2.08);
    }
    if (pickup) {
      box(g, dark, 0, 1.065, 1.39, width * 0.86, 0.04, 1.95);
      box(g, paint, 0, 1.12, 2.43, width, 0.37, 0.16);
    }
    if (van) {
      box(g, paint, 0, 1.64, 1.33, width * 0.97, 1.57, 2.47);
      for (const s of [-1, 1])
        box(g, glass, s * 0.47, 1.89, 2.575, 0.84, 0.8, 0.05);
    }
    if (type === "taxi")
      box(g, "#ffce45", 0, height + 0.15, 0, 0.68, 0.24, 0.28);
  }
  const end = length / 2 + 0.025;
  box(g, dark, 0, 0.41, end, width, 0.16, 0.09);
  for (const s of [-1, 1]) {
    box(g, "#ff2413", s * width * 0.36, 0.69, end, 0.39, 0.15, 0.08);
    box(g, "#ffefcf", s * width * 0.36, 0.72, -end, 0.39, 0.14, 0.065);
  }
  box(g, "#f8eabb", 0, 0.59, end, 0.47, 0.125, 0.1);
  return g;
}
vehicle("truck", 0xce3521, 2.5, 9, [-3.3, 2.05, 3.36], 0.5);
vehicle("compact", 0x11aab5, 1.8, 3.7, [-1.22, 1.2], 0.345);
vehicle("pickup", 0xb93927, 2.1, 5, [-1.64, 1.61], 0.43);
vehicle("taxi", 0xffb019, 1.92, 4.5, [-1.45, 1.47], 0.36);
vehicle("van", 0xecebe4, 2.05, 5.2, [-1.72, 1.71], 0.41);
vehicle("sedan", 0x4769be, 1.92, 4.54, [-1.48, 1.45], 0.36);
const works = new THREE.Group();
scene.add(works);
traffic.push(works);
works.userData = { type: "works", width: 3.05, length: 1.45, speed: 0 };
for (const s of [-1, 1]) {
  box(works, 0x30303a, s * 0.81, 0.1, 0, 0.46, 0.2, 0.7);
  box(works, 0xdddddc, s * 0.81, 0.66, 0, 0.12, 1.18, 0.12);
  box(works, "#ffc328", s * 0.81, 1.42, 0, 0.2, 0.24, 0.2);
  box(works, 0x242323, s * 1.29, 0.05, 0.41, 0.51, 0.1, 0.51);
  part(
    works,
    new THREE.ConeGeometry(0.24, 0.86, 16),
    "#ff5315",
    s * 1.29,
    0.48,
    0.41,
  );
  part(
    works,
    new THREE.CylinderGeometry(0.107, 0.152, 0.15, 16),
    "#fffde8",
    s * 1.29,
    0.46,
    0.41,
  );
}
box(works, "#fff8de", 0, 0.91, 0, 2.3, 0.6, 0.16);
for (let i = -2; i <= 2; i++)
  box(works, "#fd4213", i * 0.44, 0.91, 0.094, 0.23, 0.59, 0.03).rotation.z =
    -0.42;
function prepareFleet() {
  traffic.forEach((o, i) => {
    Object.assign(o.userData, {
      lane: [0, 4.2, -4.2, 4.2, 0, -4.2, 4.2][i],
      ahead: i === 6 ? 145 : 48 + i * spacing(),
      done: false,
      targetLane: null,
    });
    o.visible = true;
  });
}
function recycle(o) {
  const t = o.userData;
  if (t.type === "works") {
    t.ahead += barrierGap();
    const lanes = [4.2, -4.2, 0];
    const first = Math.floor(rand() * 3);
    t.lane = [0, 1, 2]
      .map((i) => lanes[(first + i) % 3])
      .find(
        (lane) =>
          !traffic.some(
            (v) =>
              v !== works &&
              Math.abs(t.ahead - v.userData.ahead) < 42 &&
              v.userData.lane === lane,
          ),
      );
  } else {
    t.ahead += 6 * spacing();
    t.targetLane = null;
    t.lane = (Math.floor(rand() * 3) - 1) * 4.2;
  }
  t.done = false;
  o.visible = true;
}

// Bắt đầu chuyển làn trước rào chắn và giới hạn tốc độ dịch ngang.
function keepClear(dt) {
  const barrier = works.userData;
  for (const vehicle of traffic) {
    const t = vehicle.userData;
    if (!t.speed) continue;
    const gap = barrier.ahead - t.ahead;
    if (t.lane === barrier.lane && gap > 0 && gap < 38)
      t.targetLane = t.lane === 0 ? 4.2 : 0;
    if (t.targetLane !== null) {
      const diff = t.targetLane - t.lane;
      t.lane += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.8);
      if (t.lane === t.targetLane) t.targetLane = null;
    }
  }
}
