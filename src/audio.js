// Tạo âm động cơ và tiếng lốp từ vận tốc, số đang gài và trạng thái phanh.
const soundButton = by("sound");
let sound = null,
  muted = deck;
function buildSound() {
  const ctx = new AudioContext(),
    bus = ctx.createGain(),
    master = ctx.createGain(),
    meter = ctx.createAnalyser();
  const compressor = ctx.createDynamicsCompressor();
  bus
    .connect(compressor)
    .connect(master)
    .connect(meter)
    .connect(ctx.destination);
  master.gain.value = 0;
  const delay = ctx.createDelay(),
    echo = ctx.createGain();
  delay.delayTime.value = 0.147;
  echo.gain.value = 0;
  bus.connect(delay).connect(echo).connect(bus);
  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function gain() {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(bus);
    return g;
  }
  function noise(freq, q) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = gain();
    src.buffer = noiseBuffer;
    src.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    src.connect(filter).connect(g);
    src.start();
    return g.gain;
  }
  const banks = [];
  for (const detune of [-4, 4]) {
    const osc = ctx.createOscillator(),
      g = gain(),
      filter = ctx.createBiquadFilter();
    const wave = ctx.createPeriodicWave(
      new Float32Array(17),
      new Float32Array([
        0, 0.34, 1, 0.25, 0.68, 0.22, 0.43, 0.09, 0.16, 0.035, 0.09, 0.07, 0.05,
        0.03, 0.02, 0.02, 0.01,
      ]),
    );
    osc.setPeriodicWave(wave);
    osc.detune.value = detune;
    osc.frequency.value = 90;
    filter.Q.value = 0.24;
    osc.connect(filter).connect(g);
    osc.start();
    banks.push({ osc, g, filter });
  }
  const intake = noise(920, 2.7),
    traction = noise(2600, 4);
  const wind = noise(500, 0.7),
    brake = noise(1750, 7),
    rumble = noise(102, 0.84),
    rush = noise(3300, 1.3);
  function burst(level, freq, duration, offset = 0) {
    const at = ctx.currentTime + offset,
      source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      volume = gain();
    source.buffer = noiseBuffer;
    filter.frequency.value = freq;
    volume.gain.setValueAtTime(level, at);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter).connect(volume);
    source.start(at);
    source.stop(at + duration);
    source.onended = () => volume.disconnect();
  }
  let gear = 0,
    loaded = false,
    wasBoosting = false,
    damage = 0,
    shiftUntil = 0;
  const ratios = [17, 26, 36, 46, 56, 67, 81];
  function target(param, value, lag = 0.055) {
    param.setTargetAtTime(value, ctx.currentTime, lag);
  }
  function tick() {
    const preview = mode === "menu" && clock < revUntil;
    const playing = deck || mode === "race" || mode === "story" || preview;
    target(master.gain, playing && !muted ? (deck || mode === "story" ? 0.22 : 0.44) : 0, 0.025);
    if (!playing || muted) return;
    const speed = preview ? 0 : deck ? pages[page][5] : velocity;
    const slowing = !deck && (keys.has("ArrowDown") || gesture === "Phanh");
    const gas = preview
      ? revUntil - clock > 0.45
      : deck
        ? page === 9
        : !slowing && (mode === "story" || boost || keys.has("ArrowUp") || gesture === "Tăng ga");
    const old = gear;
    while (gear < 6 && speed >= ratios[gear]) gear++;
    while (gear > 0 && speed < ratios[gear - 1] * 0.81) gear--;
    if (old !== gear) {
      shiftUntil = ctx.currentTime + 0.11;
      burst(0.68, 290, 0.14);
    }
    if (loaded && !gas && !slowing) {
      burst(0.64, 540, 0.11);
      burst(0.35, 390, 0.09, 0.128);
      burst(0.2, 700, 0.05, 0.245);
    }
    if (gas && !loaded) burst(0.55, 380, 0.18);
    if (mode === "race" && boost && !wasBoosting) {
      burst(1.1, 190, 0.34);
      burst(0.58, 3600, 0.55);
    }
    wasBoosting = mode === "race" && boost;
    loaded = gas;
    if (hits > damage) {
      burst(.82+lastStrike, 240+lastStrike*160, .33+lastStrike*.14);
      burst(.36+lastStrike*.52, 2800, 0.18);
      burst(.39*lastStrike,930,.28,.075);
    }
    damage = hits;
    const shifting = ctx.currentTime < shiftUntil;
    const rpm = preview
      ? 1150 + 6100 * Math.sin((Math.PI * (revUntil - clock)) / 2.1) ** 2
      : Math.min(8550, Math.max(1050, (8500 * speed) / ratios[gear]));
    for (const { osc, g, filter } of banks) {
      const cylinders = { V8: 8, V12: 12, W16: 16 }[cars[selected].engine];
      target(osc.frequency, (rpm * cylinders) / 480, 0.034);
      target(g.gain, shifting ? 0.034 : gas ? 0.25 : slowing ? 0.055 : 0.108);
      target(filter.frequency, (gas ? [2850,2400,4100][selected] : slowing ? 580 : 1150)*(viewIndex===1?.72:1));
    }
    target(intake, gas ? 0.22 : 0.014);
    target(traction, Math.abs(steering) * speed * 0.0023);
    target(wind, (viewIndex===1?.000031:.000054)*speed*speed);
    target(rumble, gas ? 0.44 : 0.24);
    target(brake, slowing && speed > 13 ? 0.24 : 0);
    target(rush, (mode === "race" && boost) || (deck && page === 9) ? 0.29 : 0);
    target(echo.gain, zone(dist) === 3 ? 0.39 : 0.025);
  }
  return {
    ctx,
    meter,
    tick,
    pass(side) {
      if (muted || mode !== "race") return;
      const at = ctx.currentTime, src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      const pan = ctx.createStereoPanner(), volume = gain();
      pan.pan.value = THREE.MathUtils.clamp(side / 5, -.85, .85);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(viewIndex === 1 ? 1150 : 1850, at);
      filter.frequency.exponentialRampToValueAtTime(320, at + .31);
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(Math.abs(side) < 5 ? .31 : .16, at + .018);
      volume.gain.exponentialRampToValueAtTime(.0001, at + .32);
      src.buffer = noiseBuffer;
      src.connect(filter).connect(pan).connect(volume);
      src.start(at);
      src.stop(at + .33);
      src.onended = () => volume.disconnect();
    },
    warn() {
      const tone = ctx.createOscillator(), volume = gain(), at = ctx.currentTime;
      tone.frequency.setValueAtTime(880, at);
      tone.frequency.setValueAtTime(1175, at + 0.065);
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(0.12, at + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.17);
      tone.connect(volume);
      tone.start(at);
      tone.stop(at + 0.18);
      tone.onended = () => volume.disconnect();
    },
    get gear() {
      return gear;
    },
  };
}
function audioOn() {
  if (muted || !window.AudioContext) return;
  sound ??= buildSound();
  if (sound.ctx.state === "suspended") sound.ctx.resume();
}
soundButton.onclick = () => {
  muted = !muted;
  audioOn();
  soundButton.textContent = muted ? "Bật tiếng" : "Tắt tiếng";
  sound?.tick();
};
soundButton.textContent = muted ? "Bật tiếng" : "Tắt tiếng";
