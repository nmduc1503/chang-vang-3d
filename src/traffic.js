// Mỗi xe có kích thước va chạm riêng. Các xe giữ khoảng cách theo độ khó.
const traffic = [],
  trafficRims = [];
// Mặt mâm thép có lỗ thông gió và vòng bu lông. Mỗi bánh chỉ cần một mesh.
function rimMap() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d");
  g.translate(128,128);
  function circle(x,y,r,fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x,y,r,0,Math.PI*2);
    g.fill();
  }
  g.fillStyle="#18191e";
  g.fillRect(-128,-128,256,256);
  const steel = g.createLinearGradient(-76,-70,70,90);
  ["#525862","#e7ebee","#838b96","#474b54","#c5c9d2"].forEach((c,i)=>steel.addColorStop(i/4,c));
  for (const [r,col] of [[126,"#22252a"],[120,"#14171b"],[114,"#24262a"],[109,"#1c1e22"],
      [94,"#101114"],[82,"#36393f"],[79,steel],[72,"#414752"],[66,steel],[40,"#333840"],[35,steel],[18,"#383c45"],[15,steel]])
    circle(0,0,r,col);
  for(let j=0;j<10;j++){
    g.rotate(Math.PI/5);
    circle(54,0,10,"#a0a3a9");
    circle(54,0,8,"#0d1016");
    circle(27,0,5,"#262a33");
    circle(26,-1,3,"#bec3c8");
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
const truckTire = new THREE.CylinderGeometry(1,1,1,32);
for(let i=0;i<66;i++) truckTire.attributes.uv.setY(i,.003);
const truckAlloy = new THREE.MeshStandardMaterial({map:rimMap(),roughness:.62,metalness:.18});
function vehicle(type, paint, width, length, axles, radius) {
  const g = new THREE.Group();
  scene.add(g);
  traffic.push(g);
  g.userData = { type, width, length, ready: true, speed: 9 };
  const dark = 0x1a202a,
    glass = 0x203445;
  box(g, dark, 0, 0.43, 0, width * 0.91, 0.32, length - 0.12);
  for (const z of axles)
    for (const s of [-1, 1]) {
      const wheel = new THREE.Group();
      wheel.position.set(s * (width * 0.5 - 0.115), radius, z);
      g.add(wheel);
      trafficRims.push(wheel);
      const tire = new THREE.Mesh(truckTire, truckAlloy);
      tire.rotation.z = Math.PI/2;
      tire.scale.set(radius, .33, radius);
      wheel.add(tire);
      wheel.userData.radius = radius;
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
// Mỗi đoàn cùng tốc độ nên khoảng trống không bị khép lại. Khoảng cách
// theo từng cặp xe, tính từ tâm đến tâm. Làn -1, 0, 1 từ trái sang phải.
const formations = [
  { speed: 9, lanes: [1,-1,0,1,0,-1,1,0,-1], gaps: [40,48,42,38,46,44,40,46,48] },
  { speed: 8, lanes: [-1,0,-1,1,0,1,0,-1,1], gaps: [23,42,26,43,24,48,25,39,36] },
  { speed: 10, lanes: [1,0,1,-1,0,-1,1,0,1], gaps: [25,38,21,23,32,42,24,32,28] },
  { speed: 11, lanes: [-1,1,0,1,0,-1,1,-1,0], gaps: [18,38,18,52,18,38,18,35,34] },
  // Cửa hầm: ba xe một cụm, mỗi cụm luôn chừa một làn trống.
  { speed: 9, lanes: [1,-1,1,0,-1,0,1,-1,1], gaps: [17,17,42,17,17,42,17,17,42] },
];
let convoyIndex = 0, direction = 1;
function placeVehicle(vehicle, ahead) {
  const profile = formations[level-1];
  const i = convoyIndex++ % profile.lanes.length;
  if (!i && convoyIndex > 1) {
    direction = level === 5 ? -direction : rand() < 0.5 ? -1 : 1;
  }
  const lane=profile.lanes[i]*direction;
  const cruise=profile.speed+3+(vehicle.userData.length>6 ? -2 : (i*7+convoyIndex)%6);
  const plan=level>1 && vehicle.userData.length<6 && (convoyIndex+level)%3===0 ?
    (lane ? -lane : direction) : 0;
  Object.assign(vehicle.userData, {
    cruise, plan, changing:false, dest:lane*4.2, roll:0, yaw:0,
    speed: cruise, lane: 4.2 * lane,
    ahead, hit: false, done: false, warned: false,
  });
  vehicle.visible = ahead < 135 && vehicle.userData.ready;
  return ahead + profile.gaps[i];
}
function prepareFleet() {
  convoyIndex = 0;
  direction = 1;
  let ahead = 24;
  for (const vehicle of traffic) ahead = placeVehicle(vehicle, ahead);
}
function recycle(o) {
  let last = 0;
  for (const other of traffic)
    if (other.userData.ready) last = Math.max(last, other.userData.ahead);
  const gaps = formations[level-1].gaps;
  placeVehicle(o, last + gaps[(convoyIndex - 1) % gaps.length]);
}
