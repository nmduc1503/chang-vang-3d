// Toàn màn hình được kích hoạt trực tiếp từ thao tác của người xem.
async function toggleScreen() {
  const root = document.documentElement;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(
        document,
      );
    } else {
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch {
    by("screen").textContent = "Dùng toàn màn hình của trình duyệt";
  }
}
by("screen").onclick = toggleScreen;
function updateScreen() {
  if (deck) return;
  const full = !!(
    document.fullscreenElement || document.webkitFullscreenElement
  );
  const label = full ? "Thoát toàn màn hình" : "Toàn màn hình";
  by("screen").title = label;
  by("screen").setAttribute("aria-label", label);
  by("screen").textContent = deck ? label : full ? "↙" : "⛶";
}
document.addEventListener("fullscreenchange", updateScreen);
document.addEventListener("webkitfullscreenchange", updateScreen);
updateScreen();

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function revealPage() {
  const stage = by("stage");
  stage.dataset.index = page;
  const gestureId = pages[page][6];
  const command = ["", "Nhận diện", "Đổi làn", "Tăng ga", "Phanh", "Nitro", "Đổi góc"][gestureId || 0];
  const equivalent = ["", "Webcam", "←   →", "↑", "↓", "Shift", "C"][gestureId || 0];
  by("simLabel").textContent = gestureId ? "MÔ PHỎNG    /    " + command.toUpperCase() : "";
  by("deckChapter").textContent = gestureId
    ? "THỰC HÀNH    /    " + slideNumber(gestureId) + " – 06"
    : ["GIỚI THIỆU", "CÂU CHUYỆN", "CÁCH CHƠI", "TÙY CHỌN", "CÔNG NGHỆ"][page] ||
      ["THẾ GIỚI 3D", "TÍN HIỆU", "THỬ THÁCH", "ĐÍCH ĐẾN"][page - 11];
  by("simKey").textContent = equivalent;
  const detail = by("detail");
  if (page === 0) detail.innerHTML = '<div class="deckRoute">05 chặng<span></span>15 km<span></span>03 xe</div>';
  if (page === 1) detail.innerHTML = '<div class="deckRoute">Cầu vượt biển<span></span>Hải đăng</div>';
  if (page === 2) detail.innerHTML =
    '<div class="scoring"><span>+100 <small>Vượt xe</small></span><span>−150 <small>Va chạm</small></span><span>−1 s <small>Mỗi va chạm</small></span></div>';
  if (page === 3) detail.innerHTML = cars.map((car,i) =>
    `<div class="deckModel" data-model="${i}"><span>${car.make} ${car.name}</span>${car.engine}</div>`).join("");
  if (page === 4) detail.innerHTML = '<div class="pipeline">Webcam <span>→</span> 21 điểm <span>→</span> Lệnh lái</div>';
  if (page === 12) detail.innerHTML = '<div class="deckRoute">F<span></span>Nháy đèn hai lần</div>';
  if (page === 13) detail.innerHTML = goals.map(
    (goal,i) => `<div class="difficulty"><span>${stageNames[i]}</span><span>${lengths[i].toLocaleString("vi-VN")} m</span><span class="density" style="width:${180*goal/Math.max(...goals)}px"></span><span>${goal} xe</span><span>${limits[i]} s</span></div>`
  ).join("");
  if (page === 14) detail.innerHTML = `<div class="deckRoute">Chặng cuối<span></span>${goals[4]} xe<span></span>${limits[4]} giây</div>`;
  stage.classList.toggle("hands", !!pages[page][6]);
  by("folio").textContent = slideNumber(page + 1) + "  /  " + pages.length;
  stage.style.setProperty("--progress", (page + 1) / pages.length);
  if (!deck || reducedMotion.matches) return;
  const dir = transitionDirection;
  const camera = renderer.domElement;
  camera.getAnimations().forEach((a) => a.cancel());
  camera.animate([{ opacity: 0.68 }, { opacity: 1 }], {
    duration: 260,
    easing: "ease-out",
  });
  by("streak")
    .getAnimations()
    .forEach((a) => a.cancel());
  by("streak").animate(
    [
      { transform: "translateX(" + dir * 135 + "%) skew(-24deg)" },
      { transform: "translateX(" + dir * -135 + "%) skew(-24deg)" },
    ],
    { duration: 335, easing: "cubic-bezier(.62,.01,.29,1)" },
  );
}
if (deck) {
  document.title = "Chạng Vạng • Lái xe bằng cử chỉ";
  const stage = document.createElement("div");
  stage.id = "stage";
  stage.className = "deck-stage";
  stage.innerHTML =
    `<div id="streak"></div><div id="folio"></div><div id="line"></div>
    <div id="deckMark">CHẠNG VẠNG</div><div id="deckChapter"></div>
    <div id="demoFrame"><span id="simLabel"></span><span id="simKey"></span></div>
    <div id="deckVehicle"></div><div id="deckNav">← &nbsp; →　Chuyển trang　　 F　Toàn màn hình</div>`;
  document.body.append(stage);
  stage.prepend(renderer.domElement, by("shade"), by("panel"));
  by("panel").setAttribute("aria-live", "polite");
  let startX;
  stage.addEventListener("pointerdown", (e) => (startX = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    if (startX === undefined) return;
    if (Math.abs(e.clientX - startX) > 45)
      setPage(page + Math.sign(startX - e.clientX));
    else if (Math.abs(e.clientX - startX) < 8)
      setPage(page + (e.clientX < innerWidth * 0.22 ? -1 : 1));
    startX = undefined;
  });
  setPage(0);
}
