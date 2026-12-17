// Mỗi xe có kích thước va chạm riêng. Các xe giữ khoảng cách theo độ khó.
const traffic = [],
  trafficRims = [];
function vehicle(type, paint, width, length, axles, radius) {
  const g = new THREE.Group();
  scene.add(g);
  traffic.push(g);
  g.userData = { type, width, length, ready: true, speed: 9 };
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
function roadCar(type, paint, width, length) {
  const g = new THREE.Group();
  g.userData = { type, paint, width, length, speed: 9, ready: false };
  scene.add(g);
  traffic.push(g);
}
roadCar("m5", 0x1467b7, 1.99, 4.96);
roadCar("italia", 0xffbb12, 1.94, 4.54);
vehicle("truck", 0xce3521, 2.5, 9, [-3.3, 2.05, 3.36], 0.5);
roadCar("aventador", 0x91ce21, 2.03, 4.83);
roadCar("m5", 0xe9e9ea, 1.99, 4.96);
roadCar("italia", 0xb6111b, 1.94, 4.54);
// Rơ-moóc có ba trục sau và hai cửa khóa dọc.
const semi = vehicle(
  "container",
  0x163d61,
  2.52,
  15,
  [-6.3, -3.65, -2.72, 4.6, 5.53, 6.46],
  0.46,
);
for (const child of [...semi.children]) if (!child.isGroup) semi.remove(child);
box(semi, 0x222632, 0, 0.57, 0, 2.32, 0.29, 14.85);
box(semi, 0xc6cbd4, 0, 1.88, -6.05, 2.43, 2.62, 2.7);
box(semi, 0x172435, 0, 2.41, -6.25, 2.46, 0.92, 2.4);
box(semi, 0xe0e2e2, 0, 3.25, -6, 2.46, 0.5, 2.65);
box(semi, 0x163e59, 0, 2.32, 1.46, 2.5, 2.83, 12.02);
for (const side of [-1, 1]) {
  for (let i = 0; i < 36; i++)
    box(semi, 0x235a77, side * 1.25, 2.32, -4.37 + i * 0.33, 0.045, 2.7, 0.13);
  for (let i = 0; i < 6; i++)
    box(
      semi,
      0x20506a,
      side * (0.14 + i * 0.192),
      2.3,
      7.488,
      0.12,
      2.63,
      0.045,
    );
  for (const x of [0.23, 0.93])
    box(semi, 0xcad1d7, side * x, 2.31, 7.54, 0.045, 2.68, 0.07);
  for (const y of [1.22, 2.25, 3.34])
    box(semi, 0xb9c4cd, side * 1.13, y, 7.545, 0.23, 0.082, 0.075);
  box(semi, "#ff3021", side * 0.94, 0.55, 7.51, 0.45, 0.15, 0.025);
  box(semi, "#ffc84a", side * 1.18, 2.3, 7.53, 0.025, 2.75, 0.03);
}
for (const y of [0.93, 3.69])
  box(semi, "#ffd779", 0, y, 7.54, 2.42, 0.046, 0.04);
box(semi, 0xb2bbbd, 0, 0.32, 7.47, 2.48, 0.15, 0.11);
box(semi, "#fff7c0", 0, 0.55, 7.53, 0.53, 0.16, 0.04);
// Giữ khoảng cách dọc giữa các xe để luôn có lối chuyển làn.
roadCar("m5", 0x81858f, 1.99, 4.96);
roadCar("italia", 0xff6433, 1.94, 4.54);
function prepareFleet() {
  const lanes = [4.2, -4.2, 0, 4.2, 0, -4.2, 4.2, 0, -4.2];
  traffic.forEach((vehicle, i) => {
    Object.assign(vehicle.userData, {
      lane: lanes[i],
      ahead: 24 + i * spacing(),
      hit: false,
      done: false,
    });
    vehicle.visible = vehicle.userData.ahead < 135;
  });
}
function recycle(o) {
  const t = o.userData;
  t.ahead += traffic.length * spacing();
  t.lane = (Math.floor(rand() * 3) - 1) * 4.2;
  t.hit = t.done = false;
  o.visible = t.ahead < 135 && t.ready;
}
