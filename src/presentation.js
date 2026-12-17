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
  if (page === 2)
    by("detail").innerHTML =
      '<div class="scoring"><span>+100 <small>Vượt xe</small></span><span>−150 <small>Va chạm</small></span></div>';
  if (page === 4)
    by("detail").innerHTML =
      '<div class="pipeline">Webcam <span>→</span> 21 điểm <span>→</span> Lệnh lái</div>';
  if (page === 10)
    by("detail").innerHTML =
      '<div class="keyGuide"><kbd>C</kbd> Đổi góc bằng bàn phím</div>';
  if (page === 13) {
    by("detail").innerHTML = goals
      .map(
        (goal, i) =>
          '<div class="difficulty"><span>' +
          lengths[i] +
          " m" +
          '</span><span class="density" style="width:' +
          goal * 13 +
          'px"></span><span>' +
          goal +
          " xe</span><span>" +
          limits[i] +
          " s</span></div>",
      )
      .join("");
  }
  stage.classList.toggle("hands", !!pages[page][6]);
  by("chapters")
    .querySelectorAll("button")
    .forEach((button, i) => {
      button.setAttribute("aria-current", i === page ? "step" : "false");
      button.classList.toggle("past", i < page);
    });
  if (reducedMotion.matches) return;
  const dir = transitionDirection;
  const camera = renderer.domElement;
  camera.getAnimations().forEach((a) => a.cancel());
  camera.animate(
    [
      {
        transform:
          "perspective(1600px) translateZ(-360px) rotateY(" +
          dir * 22 +
          "deg) translateX(" +
          dir * 250 +
          "px)",
        opacity: 0.25,
      },
      {
        transform:
          "perspective(1600px) translateZ(55px) rotateY(" + dir * -3 + "deg)",
        opacity: 1,
        offset: 0.68,
      },
      { transform: "perspective(1600px) translateZ(0) rotateY(0deg)" },
    ],
    { duration: 810, easing: "cubic-bezier(.19,.73,.21,1)" },
  );
  by("streak")
    .getAnimations()
    .forEach((a) => a.cancel());
  by("streak").animate(
    [
      { transform: "translateX(" + dir * 135 + "%) skew(-24deg)" },
      { transform: "translateX(" + dir * -135 + "%) skew(-24deg)" },
    ],
    { duration: 500, easing: "cubic-bezier(.62,.01,.29,1)" },
  );
}
if (deck) {
  document.title = "Chạng Vạng • Lái xe bằng cử chỉ";
  const stage = document.createElement("div");
  stage.id = "stage";
  stage.className = "deck-stage";
  stage.innerHTML = '<div id="streak"></div><div id="targetRing"></div>';
  document.body.append(stage);
  stage.prepend(renderer.domElement, by("shade"), by("panel"));
  by("panel").setAttribute("aria-live", "polite");
  const chapters = document.createElement("nav");
  chapters.id = "chapters";
  chapters.setAttribute("aria-label", "Chọn trang");
  for (const [i, item] of pages.entries()) {
    const btn = document.createElement("button");
    btn.title = slideNumber(i + 1) + " · " + item[0];
    btn.setAttribute("aria-label", btn.title);
    btn.onclick = () => setPage(i);
    chapters.append(btn);
  }
  by("nav").prepend(chapters);
  by("nav").append(by("screen"));
  by("prev").ariaLabel = "Trang trước";
  by("next").ariaLabel = "Trang sau";
  let startX;
  stage.addEventListener("pointerdown", (e) => (startX = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    if (Math.abs(e.clientX - startX) > 45)
      setPage(page + Math.sign(startX - e.clientX));
  });
  setPage(0);
}
