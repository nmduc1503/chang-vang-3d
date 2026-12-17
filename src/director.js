// Máy quay chỉ dùng cho trình chiếu. Các góc bên ngoài luôn nhắm vào xe.
const shots = [
  "Tự động",
  "Buồng lái",
  "Bám đuôi",
  "Trái",
  "Phải",
  "Trên cao",
  "Sát đường",
  "Đầu xe",
];
const sequences = [
  [7, 3, 6, 2],
  [1, 2, 4],
  [5, 2, 1],
  [3, 7, 4, 6],
  [4, 5, 1],
  [2, 1],
  [5, 1, 2],
  [6, 2, 1],
  [1, 2],
  [2, 6, 4],
  [2, 1],
  [5, 3, 2],
  [1, 7, 6],
  [5, 2, 1],
  [7, 4, 2, 1],
];
let manualShot = 0,
  shotStart = 0,
  lastCut = "";
function selectShot(n) {
  manualShot = n;
  shotStart = clock;
  by("angles").value = String(n);
}
if (deck) {
  const bar = document.createElement("div");
  bar.id = "director";
  bar.innerHTML =
    '<span id="shotLabel"></span><select id="angles" aria-label="Góc máy trình chiếu">' +
    shots
      .map((s, i) => '<option value="' + i + '">' + s + "</option>")
      .join("") +
    "</select>";
  by("stage").append(bar);
  bar.onpointerdown = bar.onpointerup = (e) => e.stopPropagation();
  by("angles").onchange = (e) => {
    selectShot(+e.target.value);
    e.target.blur();
  };
  addEventListener("keydown", (e) => {
    if (e.repeat || e.target.tagName === "SELECT") return;
    if (e.code === "KeyC") selectShot(viewIndex === 1 ? 2 : 1);
    if (/^Digit[0-7]$/.test(e.code)) selectShot(+e.code.slice(-1));
  });
}
function film(dt) {
  const seq = sequences[page],
    duration = page === 10 ? 3.8 : 5.6;
  const t = reducedMotion.matches ? 0 : Math.max(0, clock - shotStart);
  const index = Math.floor(t / duration),
    n = manualShot || seq[index % seq.length];
  const id = page + "/" + n;
  if (lastCut !== id) {
    lastCut = id;
    by("shotLabel").textContent =
      "CAM 0" + n + "   /   " + shots[n].toUpperCase();
    if (!reducedMotion.matches && t > 0.4) {
      renderer.domElement.animate(
        [{ filter: "brightness(1.42)" }, { filter: "brightness(1)" }],
        { duration: 210 },
      );
    }
  }
  const u = manualShot
    ? 0.5 + 0.5 * Math.sin(t * 0.52)
    : (t % duration) / duration;
  const sweep = Math.sin((u - 0.5) * Math.PI);
  const lane = page === 6 || page === 2;
  const phase = clock * 1.25;
  const x = lane ? (n === 3 || n === 4 ? 1.0 : 3.65) * Math.sin(phase) : 0;
  steering = lane ? 0.5 * Math.cos(phase) : 0.045 * Math.sin(clock * 1.7);
  player.position.set(x, 0, 0);
  player.rotation.set(0, -steering * 0.055, -steering * 0.015);
  velocity = pages[page][5];
  boost = page === 9;
  if (page === 7) velocity = 26 + 24 * (0.5 - 0.5 * Math.cos(clock * 1.3));
  if (page === 8) velocity = 29 + 17 * Math.cos(clock * 1.3);
  if (boost) velocity = 65;
  nitro = boost ? 100 - ((clock * 24) % 100) : 100;
  dist =
    pages[page][4] +
    (page === 7
      ? 38 * clock - (12 / 1.3) * Math.sin(clock * 1.3)
      : page === 8
        ? 29 * clock + (17 / 1.3) * Math.sin(clock * 1.3)
        : velocity * clock);
  traffic.forEach((v, k) => {
    v.visible = v.userData.ready && k < (page === 13 ? 8 : page === 3 ? 0 : 4);
    const d =
      (page === 8 ? 13 + 5 * Math.cos(phase) : 19) +
      k * 17 -
      5 * Math.sin(phase * 0.7 + k);
    v.position.set(center(d) + [0, 4.1, -4.1][k % 3], 0, -d);
    v.rotation.y = -Math.atan(center(d + 1) - center(d));
  });
  viewIndex = Number(n === 1);
  if (n === 1) {
    cam.setViewOffset(1920, 1080, -315, 0, 1920, 1080);
    driveCamera(true);
  } else {
    // Góc phương vị, độ cao, bán kính, tâm ngắm theo Y và Z, trường nhìn.
    const [angle, y, r, h, z, fov] = [
      null,
      null,
      [0.15 * sweep, 2.22 + 0.34 * sweep, 6.1, 0.89, -3, 48],
      [-1.57 + 0.45 * sweep, 1.13 + 0.32 * sweep, 6.7, 0.65, 0, 46],
      [1.57 + 0.51 * sweep, 1.42 - 0.52 * sweep, 6.8, 0.64, 0, 46],
      [0.22 * sweep, 5.55 + 0.25 * sweep, 2.6, 0.35, -0.35, 77],
      [-0.58 + 0.34 * sweep, 0.24 + 0.09 * sweep, 5.45, 0.69, 0, 44],
      [Math.PI + 0.66 + 0.38 * sweep, 1.44 + 0.5 * sweep, 5.8, 0.63, 0, 45],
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
  showExhaust(dt);
  updateCabin(true);
  sound?.tick();
  renderer.render(scene, cam);
  handDemo();
}
