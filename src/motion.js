// Các lớp ở các khoảng cách khác nhau: mây, tàu ngoài vịnh, cánh quạt và xe trên đường pit.
const bayTraffic = new THREE.Group();
scene.add(bayTraffic);
const boats = [];
for (let i = 0; i < 4; i++) {
  const boat = new THREE.Group();
  bayTraffic.add(boat);
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-5, 0);
  hullShape.lineTo(4.2, 0);
  hullShape.lineTo(6.2, 0.93);
  hullShape.lineTo(-5.4, 0.75);
  hullShape.closePath();
  part(
    boat,
    new THREE.ExtrudeGeometry(hullShape, { depth: 2.6, bevelEnabled: false }),
    0x263a4b,
    0,
    0,
    -1.3,
  );
  box(boat, 0xe1e2db, 0, 1, 0, 8.8, 0.8, 2.3);
  box(boat, 0x314655, 0, 1.6, 0, 7.3, 0.55, 2);
  for (let x = -3; x <= 3; x++)
    box(boat, 0xe4e3d8, x, 1.62, 0, 0.075, 0.56, 2.04);
  box(boat, 0xffffff, 0, 1.98, 0, 7.7, 0.17, 2.2);
  box(boat, 0xe7e6df, 1.4, 2.9, 0, 0.09, 1.9, 0.09);
  const wake = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 5),
    new THREE.MeshBasicMaterial({
      map: bloom,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-14, 0.04, 0);
  boat.add(wake);
  boats.push(boat);
}
const windFarm = new THREE.Group();
scene.add(windFarm);
const rotors = [];
for (let i = 0; i < 6; i++) {
  const pole = new THREE.Group();
  windFarm.add(pole);
  part(pole, new THREE.CylinderGeometry(0.48, 1.1, 36, 12), 0xd9e0e1, 0, 18, 0);
  const rotor = new THREE.Group();
  rotor.position.set(0, 36, 1);
  pole.add(rotor);
  part(rotor, new THREE.SphereGeometry(1.12, 12, 8), 0xfdfbf7);
  for (let arm = 0; arm < 3; arm++) {
    const blade = part(
      rotor,
      new THREE.CylinderGeometry(0.12, 0.75, 16, 6),
      0xf3f2eb,
    );
    const a = (arm * Math.PI * 2) / 3;
    blade.rotation.z = a;
    blade.position.set(-Math.sin(a) * 8.6, Math.cos(a) * 8.6, 0);
  }
  rotors.push({ pole, rotor });
}
// Đoàn tàu chạy ngang trên cầu cạn ở các đoạn phố.
const viaduct = new THREE.Group(),
  metro = new THREE.Group();
scene.add(viaduct);
viaduct.add(metro);
box(viaduct, 0x59616a, 0, 6.7, 0, 62, 0.84, 4.4);
for (const side of [-1, 1]) {
  box(viaduct, 0x818994, side * 8.9, 3.35, 0, 1.22, 6.7, 2.4);
  box(viaduct, 0x313943, 0, 7.18, side * 0.84, 62, 0.16, 0.12);
  box(viaduct, "#ffdfa2", 0, 6.26, side * 1.92, 26, 0.06, 0.06);
}
for (let i = -1; i <= 1; i++) {
  const car = new THREE.Group();
  metro.add(car);
  car.position.x = i * 12.5;
  box(car, 0xb9c4c9, 0, 8.82, 0, 12, 2.8, 2.65);
  box(car, 0x162637, 0, 9.02, 0, 12.05, 1.34, 2.72);
  box(car, 0x18669c, 0, 8.03, 0, 12.08, 0.39, 2.72);
  box(car, 0x53616b, 0, 10.27, 0, 10, 0.23, 2.38);
  for (let k = -3; k <= 3; k++)
    box(car, "#ffe6ab", k * 1.6, 9.04, 0, 1.2, 0.94, 2.75);
}
let motionTime = 0;
function moveWorld(dt) {
  roadMarkers();
  if (mode !== "paused") motionTime += dt;
  skyline.material.uniforms.elapsed.value = motionTime;
  const crossing = 140 + Math.ceil((dist - 165) / 180) * 180;
  const gap = crossing - dist;
  viaduct.visible = gap < 155 && [0, 4].includes(zone(crossing));
  if (viaduct.visible) {
    viaduct.position.set(center(gap), 0, -gap);
    viaduct.rotation.y = -Math.atan(center(gap + 1) - center(gap));
    metro.position.x = ((motionTime * 12 + crossing * 0.2) % 102) - 51;
  }
  bayTraffic.visible = bay.visible && zone(dist) === 2;
  if (bayTraffic.visible)
    boats.forEach((boat, i) => {
      const d = 38 + i * 61 - (dist % 244);
      const ahead = d < -15 ? d + 244 : d;
      const side = i % 2 ? 1 : -1;
      boat.position.set(
        center(ahead) +
          side * (32 + i * 9 + 9 * Math.sin(motionTime * 0.29 + i)),
        0.04 + 0.08 * Math.sin(motionTime * 2 + i),
        -ahead,
      );
      boat.rotation.z = 0.022 * Math.sin(motionTime * 1.6 + i);
    });
  windFarm.visible = zone(dist) === 1 || zone(dist) === 2;
  if (windFarm.visible)
    rotors.forEach(({ pole, rotor }, i) => {
      const d = ((i * 50 + 300 - (dist % 300)) % 300) - 48;
      pole.position.set(
        center(d) + (i % 2 ? 1 : -1) * (57 + 13 * (i % 3)),
        -3,
        -d,
      );
      pole.rotation.y = i % 2 ? -0.55 : 0.55;
      rotor.rotation.z = motionTime * (0.62 + i * 0.035) + i;
    });
}
// Một xe chạy ngang sau cửa xưởng, được cắt theo mép cửa.
const pitLane = new THREE.Scene();
const pitLens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
pitLens.position.z = 10;
pitLane.add(new THREE.HemisphereLight(0xffffff, 0xb8d9fa, 2.6));
const pitSun = new THREE.DirectionalLight(0xffffff, 2);
pitSun.position.set(1, 3, 2);
pitLane.add(pitSun);
let passingCar;
function renderPitLane(ratio) {
  if (!passingCar) {
    const source = traffic.find(
      (v) => v.userData.type === "italia" && v.userData.ready,
    );
    if (!source) return;
    passingCar = source.clone();
    passingCar.visible = true;
    passingCar.rotation.y = Math.PI / 2;
    pitLane.add(passingCar);
  }
  const t = (clock % 6.8) / 6.8;
  const x = 1.25 - t * 1.52;
  if (x < -0.08) return;
  pitLens.left = -ratio;
  pitLens.right = ratio;
  pitLens.updateProjectionMatrix();
  const scale = 1 / pit.repeat.y;
  passingCar.scale.setScalar(0.065 * scale);
  passingCar.position.set(
    (((x - pit.offset.x) / pit.repeat.x) * 2 - 1) * ratio,
    (0.473 - 0.024 * x - pit.offset.y) * scale * 2 - 1,
    0,
  );
  const left = Math.max(0, (0.534 - pit.offset.x) / pit.repeat.x);
  if (left >= 1) return;
  renderer.setScissor(
    left * innerWidth,
    0,
    (1 - left) * innerWidth,
    innerHeight,
  );
  renderer.setScissorTest(true);
  renderer.render(pitLane, pitLens);
  renderer.setScissorTest(false);
}
// Biển báo gắn với mốc đường thật. Dùng lại các mặt biển giữa các khung hình.
function markerTexture(text, finish) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = finish ? "#151b23" : "#075649";
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#f7fbfa";
  g.lineWidth = 6;
  g.strokeRect(7, 7, 498, 146);
  g.fillStyle = "#fafbf6";
  g.font = "bold 82px sans-serif";
  g.textAlign = "center";
  g.fillText(text, 256, 110);
  if (finish)
    for (const x of [20, 418])
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 6; b++)
          if ((a + b) % 2 === 0) g.fillRect(x + a * 19, 23 + b * 19, 19, 19);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const boards = [];
for (let m = 500; m <= 4000; m += 500) {
  const g = new THREE.Group();
  scene.add(g);
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.91),
    new THREE.MeshBasicMaterial({ map: markerTexture(m + " m", false) }),
  );
  surface.position.y = 2.32;
  g.add(surface);
  for (const x of [-0.84, 0.84])
    box(g, 0x818789, x, 1.2, -0.07, 0.065, 2.4, 0.07);
  boards.push({ m, g });
}
const arch = new THREE.Group();
scene.add(arch);
for (const x of [-6.95, 6.95])
  box(arch, 0x2a3544, x, 3.21, 0, 0.34, 6.42, 0.44);
const flag = new THREE.Mesh(
  new THREE.PlaneGeometry(14.3, 2.25),
  new THREE.MeshBasicMaterial({
    map: markerTexture("ĐÍCH", true),
    side: THREE.DoubleSide,
  }),
);
flag.position.y = 5.63;
arch.add(flag);
function roadMarkers() {
  for (const { m, g } of boards) {
    const d = m - dist;
    g.visible =
      !deck && m < finishLine() && d > -10 && d < 150 && zone(m) !== 3;
    if (g.visible) {
      g.position.set(center(d) + 9.1, 0, -d);
      g.rotation.y = -Math.atan(center(d + 1) - center(d)) - 0.13;
    }
  }
  const d = finishLine() - dist;
  arch.visible = !deck && d < 155;
  if (arch.visible) {
    arch.position.set(center(d), 0, -d);
    arch.rotation.y = -Math.atan(center(d + 1) - center(d));
  }
}
// Cờ vải chuyển động theo gió trên các đoạn đường mở.
const pennants = [];
for (const side of [-1, 1]) {
  const tex = graphic(128, 512, (g) => {
    g.fillStyle = side < 0 ? "#162b40" : "#b32b1b";
    g.fillRect(0, 0, 128, 512);
    g.fillStyle = "#fff";
    g.translate(88, 447);
    g.rotate(-Math.PI / 2);
    g.font = "italic 900 58px Arial";
    g.fillText(side<0?"XƯỞNG 05":"CV RACING", 0, 0,328);
    g.fillStyle = "#ffce26";
    for (let j = 0; j < 3; j++) g.fillRect(354 + j * 24, -59, 14, 74);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    side: THREE.DoubleSide,
    roughness: 0.83,
  });
  const geo = new THREE.PlaneGeometry(0.915, 3.65, 7, 12);
  for (let n = 0; n < 6; n++) {
    const flag = new THREE.Mesh(geo, mat);
    scene.add(flag);
    pennants.push({ flag, n, side });
  }
}
function raceScenery() {
  for (const { flag, n, side } of pennants) {
    const base = Math.floor((dist + 15) / 180) * 180;
    let at = base + 30 * n;
    if (at < dist - 15) at += 180;
    const d = at - dist,
      r = zone(at);
    flag.visible = d < 147 && r !== 3 && r !== 1 && at % 180 < 100;
    if (!flag.visible) continue;
    const x = center(d) + side * 8.88;
    flag.position.set(x, 3.49, -d);
    flag.rotation.y = -side * 0.43 - Math.atan(center(d + 1) - center(d));
    put(
      "steelRail",
      x + side * 0.42,
      2.73,
      -d + side * 0.42 * -Math.sin(flag.rotation.y),
      0.057,
      5.46,
      0.057,
      0x929da5,
    );
    if (
      n === 0 ||
      !flag.geometry.userData.updated ||
      flag.geometry.userData.updated !== clock
    ) {
      const a = flag.geometry.attributes.position;
      for (let j = 0; j < a.count; j++) {
        const u = 0.5 - a.getX(j) * side;
        a.setZ(
          j,
          u * (0.065 * Math.sin(a.getY(j) * 3 + motionTime * 4 + u * 4) + 0.08),
        );
      }
      a.needsUpdate = true;
      flag.geometry.userData.updated = clock;
    }
  }
}
