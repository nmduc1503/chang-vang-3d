// Phim chạy trên cảnh thật, không thay đổi đồng hồ hay thành tích cuộc đua.
const milestones = [
  "Qua cầu, bộ đàm rè lên. “Còn nhớ đường về phố cũ không con?”",
  "Tiệm sửa xe của bố vẫn sáng đèn. Trên cửa kính còn nguyên nét vẽ ngày ấy.",
  "Ở khúc cua trên đèo, tôi tự nhả ga. Lần đầu tiên bố không cần nhắc.",
  "Giữa nghìn ô cửa sáng, tôi nhận ra hai nhịp chớp quen thuộc bên kia núi.",
  "Đúng 18:08, bố đặt chìa khóa xưởng 05 vào tay tôi. “Từ mai con mở cửa xưởng nhé.” Tôi mở cửa bên ghế phụ. “Bố lên đi, con chở bố về.”",
];
let filmTime = 0,
  storyBeat = -1,
  savedStory;
const intro = document.createElement("section");
function makeTower() {
  const tower = new THREE.Group(),
    pivot = new THREE.Group();
  const disk = (r1, r2, h, y, c, lit = false) => {
    const mat = lit
      ? new THREE.MeshBasicMaterial({ color: c })
      : new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 });
    const part = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 36), mat);
    part.position.y = y;
    tower.add(part);
    return part;
  };
  disk(4, 6, 3, -1, 0x374050);
  for (let i = 0; i < 5; i++)
    disk(
      2.05 - (i + 1) * 0.18,
      2.05 - i * 0.18,
      2.4,
      1.7 + i * 2.4,
      i % 2 ? 0xbf3221 : 0xfff2ce,
    );
  disk(2, 1.4, 0.55, 12.7, 0x29303b);
  disk(1.08, 1.08, 1.65, 13.65, 0xffdfa2, true);
  disk(0.12, 1.6, 1, 14.95, 0xb63120);
  disk(0.055, 0.08, 1.4, 15.7, 0x323646);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const post = disk(0.045, 0.045, 1, 13.4, 0x191e26);
    post.position.x = 1.8 * Math.cos(a);
    post.position.z = 1.8 * Math.sin(a);
    if (i % 2 === 0) {
      const bar = disk(0.064, 0.064, 1.75, 13.65, 0x131a24);
      bar.position.x = 1.11 * Math.cos(a);
      bar.position.z = 1.11 * Math.sin(a);
    }
  }
  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.056, 6, 48),
    new THREE.MeshBasicMaterial({ color: 0x333c49 }),
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 13.9;
  tower.add(rail);
  pivot.position.y = 13.7;
  tower.add(pivot);
  const lamp = luminous(0xffdf98);
  flare(tower, lamp, 0, 13.7, 1.26, 11, 11);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(5, 70, 36, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "varying float power;void main(){power=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying float power;void main(){gl_FragColor=vec4(1.,.78,.44,.115*power*power);}",
    }),
  );
  beam.rotation.x = -Math.PI / 2;
  beam.position.z = 35;
  pivot.add(beam);
  tower.visible = false;
  scene.add(tower);
  return { tower, pivot, lamp };
}
const beacon = deck ? null : makeTower();
const cuts = [
  [
    0,
    4.6,
    "KÝ ỨC   /   CẦU VƯỢT BIỂN",
    "Hồi nhỏ, tôi vẽ đường trên kính.<br>Bố cứ thế lái theo.",
  ],
  [
    4.6,
    9.4,
    "17:42   /   KÊNH BỘ ĐÀM 05",
    "“Hết ca này bố nghỉ. Chìa khóa xưởng 05,<br>con có muốn giữ không?”",
  ],
  [
    9.4,
    14.4,
    "17:49   /   VẠCH XUẤT PHÁT",
    "Mười năm trước, bố treo găng để mở xưởng.<br>Hôm nay, tôi đeo lại đôi găng ấy.",
  ],
  [
    14.4,
    19.4,
    "18:00   /   MŨI ĐÁ",
    "Qua năm chặng, tôi sẽ trả lời bố.<br>Hai nhịp đèn là lời đồng ý.",
  ],
  [19.4, 24, "LỜI HẸN Ở HẢI ĐĂNG", "Chạng Vạng"],
];
const paths = [
  [
    [-3, 1.1, -4.5],
    [-4.6, 0.68, -2.7],
    [-5.3, 0.74, 0.18],
    [-4.4, 1.12, 3.1],
  ],
  [
    [0.5, 2, 5.5],
    [1, 2.3, 6.5],
  ],
  [
    [-3.5, 5.8, 5],
    [-2, 3.3, 5.8],
    [0.75, 1.4, 5.4],
    [2.65, 0.52, 4.2],
  ],
  [
    [-3.5, 2.4, 4.7],
    [-1.2, 2.1, 5.4],
    [1.35, 1.12, 5.85],
  ],
  [
    [-5.4, 1.7, -3.7],
    [-4.3, 1.1, -4.25],
    [-2.7, 0.7, -4.85],
  ],
].map(
  (list) =>
    new THREE.CatmullRomCurve3(list.map((p) => new THREE.Vector3(...p))),
);
function playIntro() {
  if (
    deck ||
    !window.raceWarm ||
    mode !== "menu" ||
    loadingCar ||
    fitting ||
    device
  )
    return;
  savedStory = { level, lighting, velocity, dist, steering, boost };
  document.body.classList.add("cinema");
  intro.classList.remove("cover");
  mode = "story";
  level = 1;
  lighting = "auto";
  filmTime = 0;
  storyBeat = -1;
  keys.clear();
  track.pause();
  audioOn();
  revUntil = 0;
  boost = false;
  for (const part of cars[selected].parts) player.add(part);
  player.add(driverSeat);
  player.visible = true;
  for (const car of traffic) car.visible = false;
}
function leaveIntro() {
  if (mode === "story") {
    beacon.tower.visible = false;
    ({ level, lighting, velocity, dist, steering, boost } = savedStory);
    mode = "menu";
    switchView(0);
    player.position.set(0, 0, 0);
    player.rotation.set(0, 0, 0);
    driveCamera(false);
    updateCabin(false);
    cars[selected].contact.rotation.set(-Math.PI/2,0,0);
    showExhaust(0);
    cam.clearViewOffset();
    for (const part of cars[selected].parts) studio.add(part);
    fitDriver();
    roll(0, 0);
    lastStudioFrame = "";
    sound?.tick();
    playMusic();
  }
  keys.clear();
  document.body.classList.remove("cinema");
  intro.classList.remove("cover");
}
function signalClick() {
  if (!sound || muted) return;
  const ctx = sound.ctx;
  for (const delay of [0, 0.32]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + delay;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(delay ? 635 : 840, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.065);
    gain.gain.setValueAtTime(0.065, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }
}
function storyFrame(dt) {
  if (!document.hidden) filmTime += dt;
  if (filmTime >= 24) {
    leaveIntro();
    renderStudio(dt);
    return;
  }
  const i = cuts.findIndex((c) => filmTime < c[1]),
    [startAt, endAt, tag, line] = cuts[i];
  const u = (filmTime - startAt) / (endAt - startAt);
  if (storyBeat !== i) {
    storyBeat = i;
    intro.dataset.cut = i;
    by("sceneTag").textContent = tag;
    by("sceneText").innerHTML = line;
    if (i === 1 || i === 3) signalClick();
    if (i === 4) flashHeadlights();
  }
  const motion = reducedMotion.matches ? 0.45 : u;
  by("storyCopy").style.opacity = Math.min(1, u * 7, (1 - u) * 9);
  by("ink").style.strokeDashoffset = 1 - Math.min(1, u * 1.65);
  by("storyProgress").style.transform = "scaleX(" + filmTime / 24 + ")";
  steering =
    i === 2 ? -0.45 * Math.sin(u * Math.PI) : 0.025 * Math.sin(filmTime * 2);
  velocity = [16, 26, 41, 12, 20][i];
  dist = [38, 120, 202, 50, 350][i] + velocity * (filmTime - startAt);
  player.position.x =
    i === 2 ? 2.1 - 4.2 * THREE.MathUtils.smootherstep(u, 0.12, 0.87) : 0;
  player.rotation.set(0, -steering * 0.14, -steering * 0.035);
  const ratio = innerWidth / innerHeight;
  cam.aspect = ratio;
  cam.clearViewOffset();
  viewIndex = Number(i === 1);
  if (viewIndex) driveCamera(true);
  else {
    const x = player.position.x;
    paths[i].getPointAt(motion, cam.position);
    cam.position.x += x;
    if (ratio < 1.25) {
      cam.position.z *= 1.35 / ratio;
      cam.position.y += 0.45;
    }
    cam.fov = i === 3 ? 58 : ratio < 1 ? 58 : 45;
    if (i === 4 && ratio > 1.25)
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        -0.19 * innerWidth,
        0,
        innerWidth,
        innerHeight,
      );
    cam.lookAt(
      x + (i === 3 ? -1.7 : 0),
      i === 3 ? 1.65 : 0.69,
      i === 3 ? -4 : 0,
    );
    driveCamera(false);
  }
  const { tower, pivot, lamp } = beacon;
  tower.visible = i === 3;
  tower.position.set(-22, -1, -86 + (dist - 50));
  pivot.rotation.y = motion * 3.6 - 1.25;
  lamp.opacity =
    0.48 + Math.pow(Math.max(0, Math.cos(pivot.rotation.y - 0.4)), 24);
  road();
  travel();
  moveWorld(dt);
  const sunset = new Date();
  sunset.setHours(17, 37 + Math.round(filmTime * 1.6), 0);
  illuminate(daylight(sunset), dt);
  showExhaust(dt);
  updateCabin(true);
  sound?.tick();
  renderer.render(scene, cam);
}
if (!deck) {
  intro.id = "prologue";
  intro.className = "cover";
  intro.innerHTML = `<div id="opening"><small>CHẠNG VẠNG　 /　 PHIM MỞ ĐẦU</small><h2>Lời hẹn ở<br><em>hải đăng</em></h2><button id="watchIntro" disabled>Đang dựng cảnh…</button></div>
 <svg id="glass" viewBox="0 0 500 150"><path id="ink" pathLength="1" d="M15 126 C 78 50 266 137 216 74 S 326 74 406 24 Q 427 10 445 27"/></svg>
 <div id="storyCopy"><small id="sceneTag"></small><h2 id="sceneText"></h2></div>
 <button id="skipIntro">Vào sảnh　→</button><div id="storyProgress"></div>`;
  document.body.append(intro);
  document.body.classList.add("cinema");
  by("watchIntro").onclick = playIntro;
  by("skipIntro").onclick = leaveIntro;
  const replay = document.createElement("button");
  replay.id = "replayStory";
  replay.textContent = "▷  Xem cốt truyện";
  by("link").after(replay);
  replay.onclick = playIntro;
  addEventListener(
    "keydown",
    (e) => {
      if (!document.body.classList.contains("cinema")) return;
      if (e.key === "Tab" || e.metaKey || e.ctrlKey) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.repeat) return;
      if (
        e.key === "Escape" ||
        e.key === " " ||
        (e.target === by("skipIntro") && e.key === "Enter")
      )
        leaveIntro();
      else if (e.key === "Enter" && mode === "menu") playIntro();
    },
    true,
  );
}

// Chuyển về cầu ở cảnh kết, giữ nguyên số mét dùng để tính điểm.
function endingLight() {
  const {tower, pivot, lamp} = beacon;
  tower.position.set(27, -1, -42);
  pivot.rotation.y = clock * 1.2;
  lamp.opacity = 0.55 + Math.pow(Math.max(0, Math.cos(pivot.rotation.y - 0.4)), 20);
  const dusk = new Date();
  dusk.setHours(18, 8, 0);
  return dusk;
}

// Bộ đàm 05 chỉ chạy khi đang đua. Không bắt người chơi đọc trong lúc cần phanh.
const channelLines = [
  ["Găng vừa tay không con? Cứ vượt khi nhìn rõ lối ra.", "Qua được đoàn xe rồi. Bố còn giữ bản vẽ của con chứ?", "Qua phố cũ đi. Bố để đèn cho con."],
  ["Con còn nhớ đường tới xưởng không?", "Cửa kính có một nét vẽ. Hệt đường con vẽ hồi bé.", "Bố đồ lại đấy. Qua cầu là tới chân đèo."],
  ["Lên đèo rồi. Lần này bố để con tự chọn lúc vượt.", "Con tự chọn được lúc nhả ga rồi. Bố nghe thấy không?", "Bên kia núi, những ô cửa đầu tiên đã sáng."],
  ["Lẫn trong đèn phố có một tín hiệu của bố.", "Con biết mình sẽ trả lời thế nào rồi.", "Hai nhịp sáng bên kia núi. Nháy đèn đáp lại bằng phím F."],
  ["Bố ở ngay bên kia hầm. Cứ đi theo ánh đèn.", "Con đã vượt đủ xe rồi. Đợi con ở chân tháp nhé!", "Ra khỏi hầm rồi. Con thấy hải đăng rồi bố ơi!"],
];
let channelIndex, lineTime, replied, signalAt, passedShop;
function resetChannel() {
  channelIndex = -1;
  lineTime = 0;
  replied = passedShop = false;
  signalAt = -10;
  by("transmission").hidden = true;
}
function speak(speaker, text) {
  hudText("caller", speaker + "　/　05");
  hudText("message", text);
  lineTime = 4.4;
}
function channelTick(dt, busy) {
  const lines = channelLines[level - 1];
  const finalLeg = dist >= finishLine() - (level === 5 ? 165 : 410);
  if (finalLeg && channelIndex < 2) {
    channelIndex = 2;
    speak(level < 3 ? "Bố" : "Tôi", lines[2]);
    if (level === 4) {
      signalAt = time;
      signalClick();
    }
  } else if (channelIndex < 0) {
    channelIndex = 0;
    speak("Bố", lines[0]);
  } else if (level === 2 && !passedShop && dist >= 1110) {
    passedShop = true;
    speak("Bố", "Nhìn bên phải kìa. Con nhận ra biển xưởng cũ không?");
  } else if (channelIndex === 0 && passed >= goals[level-1] && (level !== 2 || dist >= 1260)) {
    channelIndex = 1;
    speak("Tôi", lines[1]);
  }
  if (!busy) lineTime = Math.max(0, lineTime - dt);
  showSignal("transmission", !busy && lineTime > 0);
}
function answerBeacon() {
  if (level !== 4 || dist < finishLine() - 410 || replied) return;
  channelIndex = 2;
  replied = true;
  speak("Bố", "Bố thấy con rồi. Hẹn ở cửa hầm bên kia nhé.");
  signalClick();
}
function storyResult() {
  if (level === 4 && replied) return "Tôi nháy đèn hai lần. Bố hiểu ngay. “Mai bố sẽ chỉ cho con cái ngăn kéo hay kẹt.”";
  if (level === 3 && hits === 0) return "Tôi qua đèo mà không sượt một chiếc xe nào. Bộ đàm khẽ rè. Bố đang cười.";
  return milestones[level-1];
}
// Hai dấu mốc của lời hẹn nằm ngay trong cảnh, không phải vật cản.
const workshop = new THREE.Group();
const replyLight = new THREE.Sprite(luminous(0xffdc80));
if (!deck) {
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 1.25),
    new THREE.MeshBasicMaterial({map: markerTexture("XƯỞNG 05", false)}),
  );
  workshop.add(sign);
  box(workshop, "#ffce78", 0, .7, 0, 4.1, .08, .18);
  replyLight.scale.set(13, 13, 1);
  workshop.visible = replyLight.visible = false;
  scene.add(workshop, replyLight);
}
function approachBeacon(active, finale) {
  const { tower, pivot, lamp } = beacon;
  const gap = finishLine() - dist;
  workshop.visible = active && level === 2 && dist > 1090 && dist < 1260;
  if (workshop.visible) {
    const d = 1250 - dist;
    workshop.position.set(center(d) + 10.1, 4.65, -d);
    workshop.rotation.y = -0.48 - Math.atan(center(d+1) - center(d));
  }
  const pulse = time - signalAt;
  const echo = pulse < 0.23 || (pulse >= 0.36 && pulse < 0.62);
  replyLight.visible = active && level === 4 && !replied && pulse < 1.5;
  if (replyLight.visible) {
    replyLight.position.set(center(63) + 4, 9, -63);
    replyLight.material.opacity = tuning.calm ? 0.6 : echo ? 1 : 0.14;
  }
  tower.visible = finale;
  if (!active || level !== 5 || gap > 210) return;
  tower.visible = true;
  tower.position.set(center(gap + 34) + 35, -1, -gap - 34);
  pivot.rotation.y = time * 1.2;
  lamp.opacity = 0.6 + Math.pow(Math.max(0, Math.cos(pivot.rotation.y - 0.4)), 20);
}
