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
const pages = [
  [
    "AVENTADOR   /   2 KM",
    "Chạng<br><em>Vạng</em>",
    "Năm màn đua từ phố đến đèo. Dùng một bàn tay để lái xe, tăng ga, phanh và bật nitro.",
  ],
  [
    "WEBCAM   /   CHUẨN BỊ",
    "Đưa tay<br><em>vào khung</em>",
    "Chọn “Lái bằng webcam”, cho phép camera rồi giơ một tay đủ sáng. Khi chấm cam bám theo đầu ngón trỏ, bấm “Bắt đầu đua”.",
  ],
  [
    "WEBCAM   /   ĐỔI LÀN",
    "Trỏ sang<br><em>hai bên</em>",
    "Duỗi ngón trỏ và gập ba ngón còn lại. Di chuyển đầu ngón sang trái hoặc phải để đổi làn. Đưa về giữa để xe về làn giữa.",
  ],
  [
    "WEBCAM   /   TĂNG GA",
    "Giơ hai ngón",
    "Duỗi ngón trỏ và ngón giữa thành chữ V. Giữ tay ở giữa khung để tăng ga trên đường thẳng. Gập ngón giữa để nhả ga.",
  ],
  [
    "WEBCAM   /   PHANH",
    "Chụm hai<br><em>đầu ngón</em>",
    "Chạm ngón cái vào đầu ngón trỏ để giảm tốc. Tách hai ngón ra rồi trỏ về làn muốn đi.",
  ],
  [
    "WEBCAM   /   NITRO",
    "Xòe bàn tay",
    "Duỗi cả năm ngón khi phía trước có khoảng trống. Gập ba ngón cuối để ngừng tăng tốc và nạp lại nitro.",
  ],
  [
    "ĐƯỜNG ĐUA   /   NGÀY VÀ ĐÊM",
    "Qua phố<br><em>lên đèo</em>",
    "Chọn Ngày, Đêm hoặc Giờ máy. Xe đi qua phố, rừng thông, cầu đỏ và đường hầm. Mỗi chặng dài 500 m.",
  ],
  [
    "THỬ THÁCH   /   5 MÀN",
    "Về đích<br><em>đúng giờ</em>",
    "Màn 1 cho 120 giây. Đến màn 5, đường đông hơn và anh chỉ có 55 giây. Vượt xe được 100 điểm, va chạm mất 150 điểm.",
  ],
];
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
  page = Math.min(7, Math.max(0, i));
  const [tag, title, body, extra] = pages[page];
  panelText(tag, title, body, page === 7 ? "Đua ngay  ↗" : "", extra);
  by("count").textContent = page + 1 + " / 8";
  by("prev").disabled = !page;
  by("next").disabled = page === 7;
  by("bar").style.width = ((page + 1) / 8) * 100 + "%";
  clock = 0;
}
by("link").href = deck ? "game.html" : "slides.html";
by("link").textContent = deck ? "Vào game ↗" : "Xem trình chiếu ↗";
by("prev").onclick = () => setPage(page - 1);
by("next").onclick = () => setPage(page + 1);
let level = 1,
  lighting = "auto",
  musicEnabled = !deck;
const track = by("track");
track.volume = 0.24;
function playMusic() {
  if (musicEnabled && (mode === "race" || deck) && !document.hidden)
    track.play().catch(() => {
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
const spacing = () => [104, 88, 74, 62, 52][level - 1];
const barrierGap = () => [390, 320, 270, 226, 190][level - 1];
const limits = [120, 95, 78, 65, 55];
function chooseLevel(value) {
  level = value;
  by("levelInfo").textContent =
    ["Tập lái", "Khởi động", "Thử thách", "Tốc độ", "Chuyên gia"][level - 1] +
    " · 2 km trong " +
    limits[level - 1] +
    " giây";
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
  const won = time <= limits[level - 1];
  stopHand();
  mode = "end";
  driving(false);
  by("stats").textContent = "";
  by("notice").textContent = "";
  panelText(
    "MÀN " + level + "   /   " + time.toFixed(1) + " GIÂY",
    won ? (level === 5 ? "Vô địch!" : "Về đích!") : "Hết giờ",
    score() + " điểm · " + passed + " lần vượt · " + hits + " va chạm",
    "Đua lại  →",
  );
  by("promote").hidden = !won || level === 5;
  by("promote").textContent = "Sang màn " + (level + 1) + " →";
}
by("promote").onclick = () => {
  chooseLevel(level + 1);
  start();
};
by("homeBtn").onclick = () => {
  stopHand();
  location.reload();
};

if (deck) {
  by("nav").hidden = by("meter").hidden = false;
  setPage(0);
} else {
  panelText(
    "ĐUA XE 3D   /   2 KM",
    "Chạng<br><em>Vạng</em>",
    "Vượt xe tải, né rào chắn và chinh phục 2 km qua phố, rừng thông, cầu đỏ và đường hầm.",
    "Bắt đầu đua  →",
  );
  by("note").textContent = "← → Lái　 ↑ Ga　 ↓ Phanh　 Shift Nitro";
}
function driving(active) {
  by("settings").hidden = true;
  by("promote").hidden = true;
  by("homeBtn").hidden = active;
  playMusic();

  document.body.classList.toggle("drive", active);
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
  if (mode !== "paused") {
    dist = passed = hits = time = flash = steering = player.position.x = 0;
    nitro = 100;
    velocity = 26;
    prepareFleet();
  }
  audioOn();
  mode = "race";
  traffic.forEach((v) => (v.visible = !v.userData.done));
  driving(true);
}
function pauseGame() {
  if (mode === "paused") return start();
  if (mode !== "race") return;
  mode = "paused";
  driving(false);
  panelText(
    "TẠM DỪNG",
    "Nghỉ một chút",
    "← → Lái xe　 ↑ Ga　 ↓ Phanh　 Shift Nitro",
    "Tiếp tục  →",
  );
}
by("go").onclick = start;
by("pause").onclick = pauseGame;
onkeydown = (e) => {
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    if (deck && !e.repeat)
      setPage(page + (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1));
  }
  if (!e.repeat && ["Escape", "p", "P"].includes(e.key)) pauseGame();
  if (!e.repeat && e.key === "Enter" && !deck && mode !== "race") {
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
