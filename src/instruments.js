// Tùy chọn của người lái. Vẫn chơi được khi trình duyệt chặn lưu trên file://.
const tuneKey = "chang-vang.driver.v1";
const defaultTuning = { sensitivity: 100, field: 55, elevation: 0, view: 0, calm: reducedMotion.matches };
const tuning = { ...defaultTuning };
const sliders = ["sensitivity", "field", "elevation"];
try {
  const saved = JSON.parse(localStorage.getItem(tuneKey));
  if (saved) {
    for (const id of sliders) {
      const input = by(id);
      if (Number.isFinite(saved[id])) {
        input.value = saved[id];
        tuning[id] = input.valueAsNumber;
      }
    }
    tuning.view = Number(saved.view === 1);
    if (typeof saved.calm === "boolean") tuning.calm = saved.calm;
  }
} catch {}
function saveTuning() {
  try { localStorage.setItem(tuneKey, JSON.stringify(tuning)); } catch {}
}
function saveView(i) {
  tuning.view = i;
  saveTuning();
}
function showTuning() {
  for (const id of sliders) by(id).value = tuning[id];
  by("perspective").value = tuning.view;
  by("calm").checked = tuning.calm;
  by("sensitivityValue").textContent = tuning.sensitivity + "%";
  by("fieldValue").textContent = baseFov(tuning.view) + "°";
  by("elevationValue").textContent = "+" + tuning.elevation + " cm";
  by("heightLabel").hidden = by("elevation").hidden = !!tuning.view;
}
function openTuning() {
  keys.clear();
  showTuning();
  by("tuning").showModal();
}
by("tune").onclick = openTuning;
by("tuning").oninput = () => {
  for (const id of sliders) tuning[id] = by(id).valueAsNumber;
  tuning.view = +by("perspective").value;
  tuning.calm = by("calm").checked;
  showTuning();
  if (mode === "paused") switchView(tuning.view);
  saveTuning();
};
by("defaults").onclick = () => {
  Object.assign(tuning, defaultTuning);
  showTuning();
  if (mode === "paused") switchView(tuning.view);
  saveTuning();
};
by("tuning").addEventListener("keydown", e => e.stopPropagation());
function baseFov(view) {
  const extra = view ? (innerWidth < innerHeight ? 38 : 13) : (innerWidth / innerHeight < 0.8 ? 21 : 0);
  return tuning.field + extra;
}
function chaseFov() {
  return baseFov(0) + (boost && !tuning.calm ? 12 : 0);
}
const chaseMounts = [[2.16, 5.25], [2.41, 6.05], [2.26, 5.64]];
function chaseTargets(eye, look) {
  const [y, z] = chaseMounts[selected], extra = tuning.elevation / 100;
  const followX = innerWidth < innerHeight ? 0.95 : 0.69;
  eye.set(player.position.x * followX, y + extra, z + extra * 1.25);
  look.set(player.position.x * followX, 0.92 - extra * 0.46, -9);
}

const hudText = (id, value) => {
  const node = by(id);
  if (node.textContent !== value) node.textContent = value;
};
let impactTime = 0, feedbackTime = 0, lastAlert = -10;
function resetInstruments() {
  impactTime = feedbackTime = 0;
  lastAlert = -10;
  by("raceLevel").textContent = slideNumber(level);
  by("routeTitle").textContent = stageNames[level-1];
  by("feedback").textContent = "";
  by("impact").hidden = by("proximity").hidden = true;
  by("nearLeft").hidden = by("nearRight").hidden = true;
  resetChannel();
}
function raceEvent(hit) {
  if (hit) impactTime = 0.36;
  // Ưu tiên va chạm nếu vừa vượt một xe khác.
  if (!hit && feedbackTime > 0 && by("feedback").className === "hit") return;
  feedbackTime = hit ? 1.25 : 0.85;
  by("feedback").className = hit ? "hit" : "pass";
  hudText("feedback", hit ? "Va chạm  −150 · −1 s" : passed === goals[level-1] ?
    "Đủ lượt vượt  +100" : "Vượt xe  +100");
}
function impactCamera() {
  if (impactTime <= 0 || tuning.calm) return;
  const a = (impactTime / 0.36) ** 2 * (viewIndex ? 0.5 : 1);
  // Chỉ xoay góc nhìn sau khi đã đặt camera. Không dịch thân xe hay tích lũy lệch.
  cam.rotateZ(0.018 * a * Math.sin(impactTime * 54));
  cam.rotateX(0.025 * a * Math.cos(impactTime * 41));
}
function showSignal(id, visible) {
  const node = by(id);
  if (node.hidden === visible) node.hidden = !visible;
}
function proximity() {
  let blocked=false, nearest = Infinity, danger = false, left = false, right = false;
  for (const o of traffic) {
    const t = o.userData;
    if (!t.ready || (t.done && !(t.hit && t.ahead>0))) continue;
    const dx = t.lane - player.position.x, span = 0.98 + t.width / 2;
    const gap = t.ahead - (2.32 + t.length / 2);
    const closing = Math.max(0, velocity - t.speed);
    const lateral = Math.abs(dx);
    if (lateral >= span && lateral < 5.2 && gap < 3.5) {
      if (dx < 0) left = true;
      else right = true;
    }
    if (lateral >= span || gap < 0 || gap >= nearest ||
        gap > Math.max(10, closing * 1.25)) continue;
    nearest = gap;
    blocked=t.hit && gap<1.4;
    danger = gap < Math.max(5, closing * 0.62);
    if (danger && !t.warned && time - lastAlert > 1.1) {
      t.warned = true;
      lastAlert = time;
      if (!muted) sound?.warn();
    }
  }
  showSignal("nearLeft", left);
  showSignal("nearRight", right);
  showSignal("proximity", Number.isFinite(nearest));
  if (Number.isFinite(nearest)) {
    by("proximity").classList.toggle("urgent", danger);
    hudText("hazard", blocked ? "Đổi làn" : (danger ? "Phanh" : "Xe trước") + " · " + Math.ceil(nearest) + " m");
  }
  return danger;
}
function drawInstruments(dt) {
  const pct = Math.floor(100 * dist / finishLine());
  const due = goals[level - 1] - passed, seconds = Math.max(0, limits[level-1] - time);
  hudText("distance", String(Math.ceil(finishLine() - dist)));
  hudText("percent", pct + "%");
  if (by("journey").getAttribute("aria-valuenow") !== String(pct)) {
    by("journey").setAttribute("aria-valuenow", pct);
    by("bar").style.transform = "scaleX(" + pct / 100 + ")";
  }
  hudText("overtakes", passed + " / " + goals[level - 1]);
  hudText("quota", due <= 0 ? "✓ Đã đủ" : "Còn " + due + " xe");
  by("targetBox").classList.toggle("complete", due <= 0);
  by("targetBox").classList.toggle("behind", due > 0 && pct >= 80);
  by("timer").classList.toggle("late", seconds <= 15);
  hudText("remaining", seconds ? seconds.toFixed(1) + " s" : "Hết giờ");
  hudText("points", String(score()));
  hudText("speed", String(Math.round(velocity * 3.6)));
  const fuel = Math.floor(nitro);
  if (by("note").textContent !== "NITRO  " + fuel + "%") {
    by("note").textContent = "NITRO  " + fuel + "%";
    by("note").style.setProperty("--fill", fuel + "%");
    by("pad").lastElementChild.textContent = "N " + fuel;
  }
  feedbackTime = Math.max(0, feedbackTime - dt);
  if (!feedbackTime) hudText("feedback", "");
  impactTime = Math.max(0, impactTime - dt);
  showSignal("impact", !tuning.calm && impactTime > 0);
  if (impactTime) by("impact").style.opacity = impactTime / 0.36;
  const urgent = proximity();
  channelTick(dt, urgent || impactTime > 0 || (innerWidth <= 660 && !by("proximity").hidden));
}
