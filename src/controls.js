// Quản lý màn chơi, điều khiển, đồng hồ và chuyển trang trình chiếu.
const keys = new Set();
let mode = deck ? "deck" : "menu",
  page = 0,
  velocity = 26,
  passed = 0,
  hits = 0,
  time = 0,
  nitro = 100,
  steering = 0,
  clock = 0,
  flash = 0,
  prevTime = 0,
  boost = false;
document.body.classList.toggle("deck", deck);
// Nội dung, góc máy, điểm xuất phát và vận tốc cho từng cảnh trình chiếu.
const pages = [
  [
    "ĐUA XE 3D  /  ĐIỀU KHIỂN BẰNG CỬ CHỈ",
    "Chạng<br><em>Vạng</em>",
    "Một bàn tay, ba làn đường và năm chặng từ 2 đến 4 km.",
    0,
    620,
    12,
  ],
  [
    "ĐỀ TÀI",
    "Tay lái<br><em>trên không</em>",
    "Có thể lái một chiếc xe đua chỉ bằng webcam? Chạng Vạng dùng vị trí ngón tay để lái và dáng bàn tay để điều chỉnh tốc độ.",
    6,
    20,
    11,
  ],
  [
    "LUẬT CHƠI",
    "Vượt xe<br><em>đúng lúc</em>",
    "Về đích trong thời gian quy định và vượt đủ số xe. Va chạm khiến xe giảm tốc, nên hãy quan sát cả làn bên cạnh.",
    2,
    1050,
    24,
  ],
  [
    "TRONG XƯỞNG",
    "Chọn xe<br><em>của bạn</em>",
    "Chọn Aventador, Bolide hoặc 458 Spider. Mở Tay đua để thử trang phục và kiểu tóc. Kéo ngang để xem từ mọi phía.",
    3,
    530,
    9,
  ],
  [
    "THỊ GIÁC MÁY TÍNH",
    "Từ ảnh<br><em>đến lệnh</em>",
    "MediaPipe theo dõi 21 điểm trên bàn tay. Game so sánh khoảng cách giữa các khớp để nhận ra cử chỉ ngay trên máy.",
    7,
    272,
    14,
  ],
  [
    "WEBCAM  /  CHUẨN BỊ",
    "Đưa tay<br><em>vào khung</em>",
    "Chọn Webcam và cho phép dùng camera. Giơ một tay đủ sáng. Khi chấm cam bám theo đầu ngón trỏ và hiện “Sẵn sàng”, chọn Đua ngay.",
    0,
    10,
    10,
    1,
  ],
  [
    "WEBCAM  /  ĐỔI LÀN",
    "Trỏ để<br><em>đổi làn</em>",
    "Duỗi ngón trỏ, gập ngón giữa, áp út và út. Di chuyển đầu ngón sang trái hoặc phải. Đưa về tâm khung để trở lại làn giữa.",
    2,
    270,
    17,
    2,
  ],
  [
    "WEBCAM  /  TĂNG GA",
    "Giơ hai<br><em>ngón tay</em>",
    "Duỗi ngón trỏ và ngón giữa thành chữ V. Giữ đầu ngón trỏ ở giữa để tăng ga trên đường thẳng. Gập ngón giữa để nhả ga.",
    7,
    510,
    30,
    3,
  ],
  [
    "WEBCAM  /  PHANH",
    "Chụm để<br><em>giảm tốc</em>",
    "Chạm đầu ngón cái vào đầu ngón trỏ khi xe phía trước quá gần. Tách hai đầu ngón để nhả phanh.",
    3,
    50,
    12,
    4,
  ],
  [
    "WEBCAM  /  NITRO",
    "Xòe tay<br><em>bứt tốc</em>",
    "Xòe cả bàn tay trên đoạn đường trống. Xe có thể đạt 234 km/h. Thu ba ngón cuối lại để ngừng nitro và nạp lại bình.",
    4,
    550,
    62,
    5,
  ],
  [
    "WEBCAM  /  GÓC LÁI",
    "Ba ngón<br><em>đổi góc</em>",
    "Duỗi ngón trỏ, giữa và áp út. Gập ngón cái và ngón út. Giữ một nhịp để đổi góc lái. Trở về một ngón rồi giơ ba ngón để đổi lại.",
    1,
    110,
    22,
    6,
  ],
  [
    "THẾ GIỚI 3D",
    "Từ biển<br><em>lên đèo</em>",
    "Qua cầu vượt biển, lách giữa phố cổ rồi vào đèo xanh. Cột đèn lướt qua nhanh hơn những dãy núi ở xa, giúp người lái cảm nhận tốc độ.",
    4,
    560,
    21,
  ],
  [
    "ÁNH SÁNG",
    "Thành phố<br><em>lên đèn</em>",
    "Chọn Đêm để chạy dưới ánh đèn đường hoặc Giờ máy để ánh sáng thay đổi theo giờ địa phương. Nhấn F trong cuộc đua để nháy đèn.",
    3,
    1010,
    14,
  ],
  [
    "NĂM MỨC KHÓ",
    "Đọc đường<br><em>xa hơn</em>",
    "Mỗi màn dài thêm 500 m. Xe đông hơn và thời gian ít hơn. Hãy quan sát làn trống phía trước xe sắp vượt.",
    2,
    1060,
    24,
  ],
  [
    "THỬ THÁCH  /  2–4 KM",
    "Đến lượt<br><em>bạn lái</em>",
    "Chọn màn đầu, bật webcam rồi thử đổi làn, tăng ga và phanh trước khi dùng nitro.",
    5,
    635,
    12,
  ],
];
const slideNumber = (n) => String(n).padStart(2, "0");
let transitionDirection = 1;
function panelText(tag, title, body, button = "", extra = "") {
  by("panel").hidden = false;
  by("tag").textContent = tag;
  by("headline").innerHTML = title;
  by("copy").textContent = body;
  by("detail").innerHTML = extra;
  by("go").hidden = !button;
  by("go").textContent = button;
  by("panel").className = "";
  void by("panel").offsetWidth;
  by("panel").className = "in";
}
function setPage(i) {
  const next = Math.max(0, Math.min(pages.length - 1, i));
  transitionDirection = next >= page ? 1 : -1;
  page = next;
  const [tag, title, body] = pages[page];
  const end = page === pages.length - 1;
  panelText(tag, title, body, end ? "Đua ngay  ↗" : "");
  by("count").textContent = slideNumber(page + 1) + " / " + pages.length;
  by("prev").disabled = page === 0;
  by("next").disabled = end;
  by("bar").style.width = ((page + 1) / pages.length) * 100 + "%";
  clock = 0;
  if (document.getElementById("stage")) {
    if (by("angles")) selectShot(0);
    revealPage();
  }
}
by("link").href = deck ? "game.html" : "slides.html";
by("link").textContent = deck ? "Vào game ↗" : "Xem trình chiếu ↗";
by("prev").onclick = () => setPage(page - 1);
by("next").onclick = () => setPage(page + 1);
let level = 1,
  lighting = "auto",
  musicEnabled = !deck;
const track = by("track");
track.volume = 0.36;
const radio = document.createElement("button");
radio.id = "radio";
radio.title = "Đổi nhạc (R)";
by("music").after(radio);
const songs = [
  ["Hot Roadway · 160 BPM", track.src],
  ["Slipstream · 172 BPM", "data:audio/mpeg;base64,@@Slipstream.mp3@@"],
  ["Afterglow · 116 BPM", "data:audio/mpeg;base64,@@Afterglow.mp3@@"],
  ["Night Shift", "data:audio/mpeg;base64,@@night.mp3@@"],
];
let song = 0;
function showSong() {
  radio.textContent = "♫  " + songs[song][0] + "   ›";
}
function switchSong() {
  song = (song + 1) % songs.length;
  track.src = songs[song][1];
  musicEnabled = true;
  showSong();
  labelMusic();
  playMusic();
}
radio.onclick = switchSong;
showSong();
addEventListener("keydown", (e) => {
  if (e.code === "KeyR" && !e.repeat) switchSong();
});

function playMusic() {
  if (
    musicEnabled &&
    (mode === "race" || mode === "menu" || deck) &&
    !document.hidden
  )
    track.play().catch((error) => {
      if (error.name === "AbortError") return;
      musicEnabled = false;
      labelMusic();
    });
  else track.pause();
}
function labelMusic() {
  by("music").textContent = musicEnabled ? "Tắt nhạc" : "Bật nhạc";
}
by("music").onclick = () => {
  musicEnabled = !musicEnabled;
  labelMusic();
  playMusic();
};
labelMusic();
document.addEventListener("visibilitychange", playMusic);
const spacing = () => [40, 32, 25, 20, 17][level - 1];

const goals = [3, 6, 10, 14, 19];
const limits = [120, 118, 115, 110, 105];
const lengths = [2000, 2500, 3000, 3500, 4000];
const finishLine = () => lengths[level - 1];
function chooseLevel(value) {
  level = value;
  by("levelInfo").textContent =
    ["Cầu vượt biển", "Phố cổ", "Đèo xanh", "Đại lộ kính", "Hầm xuyên núi"][
      level - 1
    ] +
    " · " +
    finishLine() +
    " m trong " +
    limits[level - 1] +
    " s · Vượt " +
    goals[level - 1] +
    " xe";
  for (const button of document.querySelectorAll("[data-level]"))
    button.classList.toggle("chosen", +button.dataset.level === level);
}
for (const button of document.querySelectorAll("[data-level]"))
  button.onclick = () => chooseLevel(+button.dataset.level);
for (const button of document.querySelectorAll("[data-light]"))
  button.onclick = () => {
    lighting = button.dataset.light;
    for (const b of document.querySelectorAll("[data-light]"))
      b.classList.toggle("chosen", b === button);
  };
chooseLevel(1);
by("settings").hidden = deck;
function finishRace() {
  const won = time <= limits[level - 1] && passed >= goals[level - 1];
  stopHand();
  mode = "end";
  driving(false);
  by("stats").hidden = true;
  by("notice").textContent = "";
  panelText(
    "MÀN " + level + "   /   " + time.toFixed(1) + " GIÂY",
    won
      ? level === 5
        ? "Vô địch!"
        : "Về đích!"
      : time > limits[level - 1]
        ? "Hết giờ"
        : "Chưa đủ lượt vượt",
    score() +
      " điểm · " +
      passed +
      "/" +
      goals[level - 1] +
      " lần vượt · " +
      hits +
      " va chạm",
    "Chơi lại",
  );
  by("promote").hidden = !won || level === 5;
  by("promote").textContent = "Sang màn " + (level + 1) + " →";
}
by("promote").onclick = () => {
  chooseLevel(level + 1);
  start();
};
function returnGarage() {
  stopHand();
  keys.clear();
  mode = "menu";
  boost = false;
  steering = dist = 0;
  player.rotation.set(0, 0, 0);
  player.position.set(0, 0, 0);
  switchView(0);
  driveCamera(false);
  updateCabin(false);
  showExhaust(0);
  for (const o of cars[selected].parts) studio.add(o);
  fitDriver();
  roll(0, 0);
  driving(false);
  document.body.classList.add("lobby");
  by("homeBtn").hidden = by("restart").hidden = true;
  by("settings").hidden = false;
  by("notice").textContent = "";
  by("go").textContent = "ĐUA NGAY  →";
  by("hand").textContent = "Webcam";
  menuText();
  lastStudioFrame = "";
}
by("homeBtn").onclick = returnGarage;
by("restart").onclick = () => {
  if (device && !handReady) stopHand();
  mode = "restart";
  start();
};
if (deck) {
  by("nav").hidden = by("meter").hidden = false;
  setPage(0);
} else {
  panelText(
    "ĐUA XE 3D   /   2–4 KM",
    "Chạng<br><em>Vạng</em>",
    "Vượt xe con, xe tải và xe container để chinh phục năm chặng qua phố, rừng thông, cầu đỏ và đường hầm.",
    "Vào đường đua  →",
  );
  by("note").textContent = "← → Lái　 ↑ Ga　 ↓ Phanh　 Shift Nitro";
}
function driving(active) {
  by("restart").hidden = mode !== "paused";
  handButton.hidden = mode !== "menu";
  document.body.classList.toggle("pausedRace", mode === "paused");
  by("settings").hidden = true;
  by("promote").hidden = true;
  by("homeBtn").hidden = active;
  playMusic();

  document.body.classList.toggle("drive", active);
  by("look").hidden = by("stats").hidden = !active;
  by("panel").hidden = by("link").hidden = active;
  by("meter").hidden = by("pause").hidden = !active;
  keys.clear();
  by("note").textContent = "";
  by("status").textContent = "";
  if (!active) by("speed").textContent = "";
}
function start() {
  if (device && !handReady) return;
  if (deck) {
    location.href = "game.html";
    return;
  }
  if (mode === "menu" && !window.raceWarm) {
    queuedStart = true;
    by("go").textContent = "Đang chuẩn bị…";
    audioOn();
    playMusic();
    return;
  }
  if (loadingCar || !cars[selected].parts) return;
  if (mode === "menu") {
    switchView(0);
    closeFitting();
    player.add(driverSeat);
    revUntil = 0;
    document.body.classList.remove("lobby");
    for (const o of cars[selected].parts) player.add(o);
    cam.position.set(0, 2.72, 6.52);
    focus.set(0, 0.92, -9);
  }
  if (mode !== "paused") {
    dist = passed = hits = time = flash = steering = player.position.x = 0;
    player.rotation.set(0, 0, 0);
    boost = false;
    by("status").textContent = "";
    nitro = 100;
    velocity = 26;
    prepareFleet();
  }
  audioOn();
  mode = "race";
  cameraSince = null;
  traffic.forEach(
    (v) =>
      (v.visible =
        v.userData.ready && !v.userData.done && v.userData.ahead < 135),
  );
  driving(true);
}
function pauseGame() {
  if (mode === "paused") return start();
  if (mode !== "race") return;
  mode = "paused";
  cameraSince = null;
  driving(false);
  panelText(
    "MÀN " +
      level +
      "   /   " +
      Math.floor(dist) +
      " m   /   " +
      finishLine() +
      " m",
    "Tạm dừng",
    "C đổi góc lái · Shift bật nitro · P tiếp tục. Thoát game để về sảnh.",
    "Tiếp tục  →",
  );
}
by("go").onclick = start;
by("pause").onclick = pauseGame;
onkeydown = (e) => {
  if (deck && e.target.tagName === "SELECT") return;
  if (fitting) return;
  if (deck && !e.repeat) {
    if (e.code === "KeyF") toggleScreen();
    if (e.code === "Home") setPage(0);
    if (e.code === "End") setPage(pages.length - 1);
    if (e.code === "PageDown" || e.code === "Space") {
      e.preventDefault();
      setPage(page + 1);
    }
    if (e.code === "PageUp") setPage(page - 1);
  }
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    if (deck && !e.repeat)
      setPage(page + (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1));
  }
  if (!e.repeat && ["Escape", "p", "P"].includes(e.key)) pauseGame();
  if (
    e.target.tagName !== "BUTTON" &&
    !e.repeat &&
    e.key === "Enter" &&
    !deck &&
    mode !== "race"
  ) {
    e.preventDefault();
    start();
  }
  keys.add(e.key);
};
onkeyup = (e) => keys.delete(e.key);
onblur = () => {
  sound?.ctx.suspend();
  keys.clear();
  if (mode === "race") pauseGame();
};
document.querySelectorAll("[data-k]").forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.k);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.k);
});
