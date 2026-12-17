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
// Giữ ba ngón đủ lâu để tránh đổi góc khi chuyển từ hai ngón sang nitro.
let cameraSince = null,
  neutralSince = null,
  cameraLatched = false;
function cameraGesture(signal, now) {
  if (signal === "Đổi góc") {
    neutralSince = null;
    if (mode !== "race") {
      cameraSince = null;
      return;
    }
    cameraSince ??= now;
    if (!cameraLatched && now - cameraSince >= 220) {
      switchView(1 - viewIndex);
      cameraLatched = true;
    }
  } else {
    cameraSince = null;
    neutralSince ??= now;
    if (now - neutralSince >= 180) cameraLatched = false;
  }
}
function stopHand() {
  cameraSince = neutralSince = null;
  cameraLatched = false;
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
  if (
    extended(12) &&
    extended(16) &&
    !extended(20) &&
    length(4, 17) < 1.35 * scale
  )
    return "Đổi góc";
  return extended(12) ? "Tăng ga" : "Lái";
}
// Mỗi lần chỉ chuyển một khung hình. Bỏ qua khung cũ nếu máy đang bận.
function handThread() {
  let task;
  self.onmessage = async ({ data }) => {
    try {
      if (data.files) {
        const files = {
          wasmLoaderPath: URL.createObjectURL(data.files.loader),
          wasmBinaryPath: URL.createObjectURL(data.files.binary),
        };
        try {
          task = await self.HandLandmarker.createFromOptions(
            files,
            data.options,
          );
        } finally {
          Object.values(files).forEach((u) => URL.revokeObjectURL(u));
        }
        self.postMessage({ ready: true });
      } else {
        const points = task.detectForVideo(data.image, data.now).landmarks[0];
        self.postMessage({ points });
      }
    } catch (e) {
      self.postMessage({ error: String(e) });
    } finally {
      data.image?.close();
    }
  };
}
async function backgroundDetector(options) {
  const url = URL.createObjectURL(
    new Blob([decode("workerData"), "\n(" + handThread.toString() + ")();"], {
      type: "text/javascript",
    }),
  );
  let worker;
  try {
    worker = new Worker(url);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("Camera worker timeout")),
        12000,
      );
      worker.onerror = (e) => {
        clearTimeout(timer);
        reject(Error(e.message));
      };
      worker.onmessage = ({ data }) => {
        clearTimeout(timer);
        data.ready ? resolve() : reject(Error(data.error));
      };
      worker.postMessage({
        files: {
          loader: new Blob([decode("loaderData")], { type: "text/javascript" }),
          binary: new Blob([decode("wasmData")], { type: "application/wasm" }),
        },
        options,
      });
    });
    return {
      worker,
      async detectForVideo(video, now) {
        const image = await createImageBitmap(video);
        return new Promise((resolve, reject) => {
          worker.onerror = (e) => reject(Error(e.message));
          worker.onmessage = ({ data }) =>
            data.error
              ? reject(Error(data.error))
              : resolve({ landmarks: [data.points] });

          try {
            worker.postMessage({ image, now }, [image]);
          } catch (e) {
            image.close();
            reject(e);
          }
        });
      },
    };
  } catch (e) {
    worker?.terminate();
    throw e;
  } finally {
    URL.revokeObjectURL(url);
  }
}
let useThread = !!(
    window.Worker &&
    window.createImageBitmap &&
    window.OffscreenCanvas
  ),
  sampling = false;
async function initDetector() {
  const blob = (id, type) =>
    URL.createObjectURL(new Blob([decode(id)], { type }));
  const wasmLoaderPath = blob("loaderData", "text/javascript"),
    wasmBinaryPath = blob("wasmData", "application/wasm");
  try {
    const files = { wasmLoaderPath, wasmBinaryPath },
      options = {
        baseOptions: { modelAssetBuffer: decode("modelData") },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minTrackingConfidence: 0.5,
      };
    if (useThread) {
      try {
        return await backgroundDetector(options);
      } catch (e) {
        console.warn("Webcam fallback", e);
        useThread = false;
      }
    }
    return await HandLandmarker.createFromOptions(files, options);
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
      "Trỏ trái/phải để lái · Hai ngón tăng ga · Giơ trỏ, giữa và áp út để đổi góc · Chụm ngón cái và trỏ để phanh · Xòe tay để bật nitro";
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
async function sample(now) {
  if (sampling || !device || !detector || now - lastSample < 55) return;
  lastSample = now;
  if (video.readyState >= 2 && previousFrame !== video.currentTime) {
    previousFrame = video.currentTime;
    let points;
    const id = session;
    sampling = true;
    try {
      points = (await detector.detectForVideo(video, performance.now()))
        .landmarks[0];
      if (id !== session) return;
      now = performance.now();
    } catch (e) {
      if (id !== session) return;
      console.warn(e);
      if (detector.worker) {
        detector.worker.terminate();
        useThread = false;
        try {
          detector = await initDetector();
          return;
        } catch (err) {
          console.warn(err);
        }
      }
      stopHand();
      if (mode === "race") pauseGame();
      by("notice").textContent =
        "Nhận diện bị gián đoạn. Bật lại webcam để tiếp tục.";
      return;
    } finally {
      sampling = false;
    }
    if (points) {
      if (now - lastSeen > 380) cameraSince = null;
      const tracking = handReady;
      lastSeen = now;
      handReady = true;
      gesture = classify(points);
      cameraGesture(gesture, now);
      const x = 1 - points[8].x;
      const target = THREE.MathUtils.clamp((x - 0.5) * 17, -4.95, 4.95);
      if (!tracking) handX = target;
      else if (Math.abs(target - handX) > 0.065)
        handX += (target - handX) * 0.78;
      by("dot").style.cssText =
        "left:" + 100 * x + "%;top:" + 100 * points[8].y + "%";
      hint.textContent =
        gesture === "Đổi góc"
          ? cameraLatched
            ? labels[viewIndex]
            : "Giữ để đổi góc…"
          : gesture + "  " + (handX < -1 ? "◀" : handX > 1 ? "▶" : "●");
      if (mode !== "race") {
        handButton.textContent = "Sẵn sàng ✓";
        by("go").disabled = false;
      }
    }
  }
  if (now - lastSeen > 380) {
    handReady = false;
    cameraSince = null;
    cameraGesture("", now);
    gesture = "";
    hint.textContent = "Đưa tay vào khung";
    by("dot").style.left = "-30px";
    by("go").disabled = true;
  }
  if (mode === "race" && now - lastSeen > 1400) pauseGame();
}

handButton.hidden = deck;
