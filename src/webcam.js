// Nhận diện bàn tay trên máy. Chỉ xin quyền camera sau khi người chơi chọn webcam.
const by = (id) => document.getElementById(id);

const video = by("cam"),
  handButton = by("hand"),
  monitor = by("monitor"),
  hint = by("hint");
let detector,
  device,
  session = 0,
  lastSample = 0,
  lastSeen = 0,
  previousFrame = -1,
  handX = 0,
  gesture = "",
  handReady = false;
function stopHand() {
  session++;
  device?.getTracks().forEach((t) => t.stop());
  device = null;
  video.srcObject = null;
  monitor.hidden = true;
  handReady = false;
  gesture = "";
  handButton.disabled = false;
  handButton.textContent = "Lái bằng webcam";
  by("go").disabled = false;
}

// Chuẩn hóa khoảng cách bằng chiều dài lòng bàn tay để cử chỉ ít phụ thuộc khoảng cách đến camera.
function classify(points) {
  const length = (a, b) =>
    Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
  const scale = length(0, 9);
  if (length(4, 8) < 0.36 * scale) return "Phanh";
  const extended = (i) => length(i, 0) > length(i - 2, 0) * 1.14;
  if (!extended(8)) return "Thả ga";
  if (extended(12) && extended(16) && extended(20)) return "Nitro";
  return extended(12) ? "Tăng ga" : "Lái";
}
async function initDetector() {
  const blob = (id, type) =>
    URL.createObjectURL(new Blob([decode(id)], { type }));
  const wasmLoaderPath = blob("loaderData", "text/javascript"),
    wasmBinaryPath = blob("wasmData", "application/wasm");
  try {
    return await HandLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: { modelAssetBuffer: decode("modelData") },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minTrackingConfidence: 0.5,
      },
    );
  } finally {
    URL.revokeObjectURL(wasmLoaderPath);
    URL.revokeObjectURL(wasmBinaryPath);
  }
}
handButton.onclick = async () => {
  const id = ++session;
  handButton.disabled = true;
  by("go").disabled = true;
  monitor.hidden = false;
  hint.textContent = "Chờ quyền camera…";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    if (id !== session) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    device = stream;
    video.srcObject = stream;
    await video.play();
    hint.textContent = "Đang khởi tạo nhận diện…";
    detector ??= await initDetector();
    if (id !== session) return;
    previousFrame = -1;
    lastSeen = 0;
    hint.textContent = "Giơ ngón trỏ trong khung";
    handButton.textContent = "Đưa tay vào khung";
    by("notice").textContent =
      "Trỏ trái/phải để lái · Hai ngón để tăng ga · Chụm ngón cái và trỏ để phanh · Xòe tay để bật nitro";
  } catch (e) {
    if (id !== session) return;
    console.warn(e);
    stopHand();
    by("notice").textContent =
      e.name === "NotAllowedError"
        ? "Camera bị chặn. Cho phép camera trong trình duyệt rồi thử lại."
        : "Chưa mở được webcam. Hãy mở game bằng Chrome và kiểm tra camera.";
  }
};
by("off").onclick = () => {
  stopHand();
  by("notice").textContent = "";
  if (mode === "race") pauseGame();
};
onpagehide = stopHand;
onfocus = () => {
  if (sound && !muted && deck) audioOn();
};

// Giới hạn tần suất suy luận và tạm dừng khi mất dấu tay.
function sample(now) {
  if (!device || !detector || now - lastSample < 55) return;
  lastSample = now;
  if (video.readyState >= 2 && previousFrame !== video.currentTime) {
    previousFrame = video.currentTime;
    let points;
    try {
      points = detector.detectForVideo(video, performance.now()).landmarks[0];
    } catch (e) {
      console.warn(e);
      stopHand();
      if (mode === "race") pauseGame();
      by("notice").textContent =
        "Nhận diện bị gián đoạn. Bật lại webcam để tiếp tục.";
      return;
    }
    if (points) {
      lastSeen = now;
      handReady = true;
      gesture = classify(points);
      const x = 1 - points[8].x;
      handX = THREE.MathUtils.clamp((x - 0.5) * 17, -4.95, 4.95);
      by("dot").style.cssText =
        "left:" + 100 * x + "%;top:" + 100 * points[8].y + "%";
      hint.textContent =
        gesture + "  " + (handX < -1 ? "◀" : handX > 1 ? "▶" : "●");
      if (mode !== "race") {
        handButton.textContent = "Sẵn sàng ✓";
        by("go").disabled = false;
      }
    }
  }
  if (now - lastSeen > 380) {
    handReady = false;
    gesture = "";
    hint.textContent = "Đưa tay vào khung";
    by("dot").style.left = "-30px";
    by("go").disabled = true;
  }
  if (mode === "race" && now - lastSeen > 1400) pauseGame();
}

handButton.hidden = deck;
