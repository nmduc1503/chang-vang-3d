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
  prevTime = 0,
  boost = false;
document.body.classList.toggle("deck", deck);
// Nội dung, góc máy, điểm xuất phát và vận tốc cho từng cảnh trình chiếu.
const pages = [
  ["ĐUA XE 3D BẰNG CỬ CHỈ TAY", "Chạng<br><em>Vạng</em>",
   "Một chiếc webcam thay tay lái trên hành trình về hải đăng.", 7, 620, 12],
  ["17:49   /   BỘ ĐÀM 05", "Lời hẹn<br><em>cuối ca</em>",
   "“Bố sắp hết ca rồi. Gặp bố dưới chân hải đăng nhé.” Vượt qua năm chặng đường để nhận chìa khóa Xưởng 05 từ tay bố.", 1, 20, 11],
  ["LUẬT ĐUA", "Vượt xe<br><em>đúng lúc</em>",
   "Nhìn làn bên, đánh lái rồi trở về khi đuôi xe đã qua hẳn. Bạn cần vượt đủ xe và về đích đúng giờ.", 5, 1050, 24],
  ["GARA   /   XƯỞNG 05", "Chọn xe<br><em>của bạn</em>",
   "Đổi màu sơn, chọn trang phục và ngồi thử sau vô lăng. Mỗi xe có vị trí ghế và âm sắc động cơ riêng.", 3, 530, 9],
  ["THỊ GIÁC MÁY TÍNH", "Máy đọc<br><em>bàn tay</em>",
   "MediaPipe xác định 21 điểm trên bàn tay. Game so khoảng cách giữa các ngón với chiều dài lòng bàn tay để nhận ra cử chỉ ở gần và xa.", 4, 272, 14],
  ["HIỆU CHỈNH", "Đặt tay trong khung",
   "Chọn Webcam ở sảnh. Giơ một tay ở nơi đủ sáng và chờ chấm cam bám theo đầu ngón trỏ.", 0, 10, 10, 1],
  ["ĐIỀU HƯỚNG", "Trỏ để đổi làn",
   "Duỗi ngón trỏ. Di tay sang trái hoặc phải để đưa xe vào khoảng trống giữa hai xe.", 0, 270, 17, 2],
  ["TĂNG GA", "Giơ hai ngón",
   "Giơ ngón trỏ và ngón giữa thành chữ V. Khi đã vượt qua xe trước, gập ngón giữa để nhả ga.", 0, 510, 18, 3],
  ["PHANH", "Chụm để giảm tốc",
   "Khi xe trước đến quá gần, chụm đầu ngón cái với ngón trỏ. Tách hai ngón để nhả phanh.", 0, 50, 32, 4],
  ["NITRO", "Xòe tay bứt tốc",
   "Đợi đường thẳng và làn trống rồi xòe cả bàn tay. Trở về tư thế một ngón để dành nitro cho lần vượt tiếp theo.", 0, 550, 62, 5],
  ["GÓC NHÌN", "Ba ngón đổi góc",
   "Duỗi ngón trỏ, giữa và áp út. Giữ khoảng một phần tư giây để chuyển giữa buồng lái và góc bám đuôi.", 0, 110, 22, 6],
  ["DỰNG CẢNH   /   THREE.JS", "Độ sâu<br><em>trên đèo</em>",
   "Nhìn qua cửa xe. Hộ lan vụt qua trước mắt, hàng cây lùi chậm hơn và dãy núi gần như đứng yên. Chênh lệch ấy tạo cảm giác tốc độ.", 6, 275, 21],
  ["ĐẠI LỘ KÍNH   /   CHẶNG 04", "Hai nhịp<br><em>đèn pha</em>",
   "Bộ đàm im tiếng. Giữa hàng nghìn ô cửa, đèn của bố lóe lên hai lần. Nhấn F khi đua để đáp lại tín hiệu ấy.", 1, 1010, 14],
  ["LỘ TRÌNH   /   15 KM", "Năm <em>chặng đua</em>",
   "Mỗi chặng dài thêm 500 m. Đồng hồ và số lượt vượt cùng quyết định kết quả.", 5, 1060, 24],
  ["18:08   /   HẢI ĐĂNG", "Chìa khóa<br><em>Xưởng 05</em>",
   "“Từ mai con mở cửa xưởng nhé.” Bố đặt chìa khóa vào tay tôi. Tôi mở cửa bên ghế phụ. “Bố lên đi, con chở bố về.”", 2, 550, 12],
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
  panelText(tag, title, body);
  clock = 0;
  if (by("stage")) revealPage();
  if (deck && window.raceWarm) deckCar();
}
if (!deck) {
  by("link").href = "slides.html";
  by("link").textContent = "Xem trình chiếu ↗";
}
by("prev").onclick = () => setPage(page - 1);
by("next").onclick = () => setPage(page + 1);
let level = 1,
  lighting = "dusk",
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
  if (!deck && e.code === "KeyR" && !e.repeat) switchSong();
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
const stageNames = ["Cầu vượt biển", "Phố cổ", "Đèo xanh", "Đại lộ kính", "Hầm xuyên núi"];

const goals = [18, 29, 40, 51, 72];
const limits = [67, 80, 94, 102, 110];
const lengths = [2000, 2500, 3000, 3500, 4000];
const finishLine = () => lengths[level - 1];
function chooseLevel(value) {
  level = value;
  by("levelInfo").textContent =
    stageNames[level - 1] +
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
  const result = won ? storyResult() : time > limits[level - 1]
    ? "Chậm " + (time - limits[level - 1]).toFixed(1) + " giây. Thử dùng nitro ở đoạn vắng."
    : "Còn thiếu " + (goals[level - 1] - passed) + " lượt vượt. Xe va chạm không được tính.";
  by("detail").innerHTML = '<p class="' + (won ? 'memory' : 'hintResult') + '">' + result + '</p>';
  by("promote").hidden = !won || level === 5;
  by("promote").textContent = "Sang màn " + (level + 1) + " →";
  (won && level < 5 ? by("promote") : by("go")).focus();
}
by("promote").onclick = () => {
  chooseLevel(level + 1);
  start();
};
function returnGarage() {
  by("detail").replaceChildren();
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
  cars[selected].contact.rotation.set(-Math.PI/2,0,0);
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
  by("look").hidden = !active;
  by("panel").hidden = by("link").hidden = active;
  by("pause").hidden = !active;
  keys.clear();
  by("note").textContent = "";
  if (!active) by("speed").textContent = "";
}
function start() {
  if (device && !handReady) return;
  if (deck) {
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
    closeFitting();
    player.add(driverSeat);
    revUntil = 0;
    document.body.classList.remove("lobby");
    for (const o of cars[selected].parts) player.add(o);
  }
  if (mode !== "paused") {
    dist = passed = hits = time = steering = player.position.x = 0;
    player.rotation.set(0, 0, 0);
    boost = false;
    jetPower = jetMix = 0;
    nitro = 100;
    velocity = 26;
    resetDrive();
    prepareFleet();
    resetInstruments();
    switchView(tuning.view);
  }
  audioOn();
  mode = "race";
  cameraSince = null;
  driving(true);
  drawInstruments(0);
  document.activeElement.blur();
}
function pauseGame() {
  if (mode === "paused") return start();
  if (mode !== "race") return;
  mode = "paused";
  cameraSince = null;
  driving(false);
  panelText(
    "MÀN " + level + "   /   " + stageNames[level - 1],
    "Tạm dừng",
    "Còn " + Math.ceil(finishLine() - dist) + " m · Vượt " + passed + "/" +
      goals[level - 1] + " xe · " + Math.max(0,limits[level - 1]-time).toFixed(1) + " s",
    "Tiếp tục  →",
    '<button id="pauseTune">Tùy chỉnh lái và camera</button>',
  );
  by("pauseTune").onclick = openTuning;
  by("go").focus({preventScroll:true});
}
by("go").onclick = start;
by("pause").onclick = pauseGame;
onkeydown = (e) => {
  if (fitting || by("tuning").open) return;
  if (deck && !e.repeat) {
    if (e.code === "KeyF" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      toggleScreen();
    }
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
  if (mode === "race") keys.add(e.key);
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
