// Chạy bằng Node và playwright-core với Google Chrome đã cài sẵn.
// Chỉ dùng dữ liệu trong tab kiểm thử, không ghi cấu hình vào trình duyệt cá nhân.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function run(browser) {
  const page = await browser.newPage({viewport: {width: 1280, height: 720}});
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  async function load(name) {
    const file = path.resolve(__dirname, "../dist", name + ".html");
    await page.goto(pathToFileURL(file).href, {timeout: 90000});
    await page.waitForFunction(() => window.raceWarm, null, {timeout: 90000});
    assert.deepEqual(errors, []);
  }
  const key = k => page.keyboard.press(k);
  const click = id => page.locator("#" + id).click();
  await load("game");
  await key("Escape");
  await click("screen");
  await page.waitForFunction(() => !!document.fullscreenElement);
  await click("screen");
  await click("tune");
  await page.locator("#sensitivity").focus();
  await key("ArrowRight");
  assert.equal(await page.evaluate(() => tuning.sensitivity), 105);
  await click("defaults");
  await click("doneTune");
  await click("go");
  await key("p");
  await click("pauseTune");
  await page.selectOption("#perspective", "1");
  await key("Escape");
  assert.deepEqual(await page.evaluate(() => [mode, viewIndex]), ["paused", 1]);
  await key("p");
  await key("1");
  await page.waitForFunction(() => mode === "race" && viewIndex === 0);
  const report = await page.evaluate(() => {
    const check = (ok, msg) => { if (!ok) throw Error(msg); };
    const restart = n => {
      chooseLevel(n);
      mode = "restart";
      start();
    };
    restart(1);
    const lead = traffic[0].userData;
    lead.ahead = 6;
    drawInstruments(0);
    check(!by("nearRight").hidden, "Bên phải");
    lead.lane = -4.2;
    drawInstruments(0);
    check(!by("nearLeft").hidden && by("nearRight").hidden, "Bên trái");
    lead.lane = 0;
    drawInstruments(0);
    check(by("proximity").classList.contains("urgent"), "Báo phanh");
    for(let i=0;i<15;i++) update(1/60);
    check(hits === 1 && passed === 0 && impactTime > 0, "Va chạm");
    restart(1);
    check(!impactTime && !hits && by("feedback").textContent === "", "Đặt lại");
    dist = finishLine() - 0.1;
    update(1/60);
    check(by("headline").textContent === "Chưa đủ lượt vượt", "Thiếu xe");
    restart(2);
    passed = goals[1];
    time = limits[1] + 1;
    dist = finishLine() - 0.1;
    update(1/60);
    check(by("headline").textContent === "Hết giờ", "Quá giờ");
    restart(4);
    dist = 3120;
    update(1/60);
    flashHeadlights();
    check(replied && by("caller").textContent.includes("Bố"), "Đáp đèn");
    // Mô phỏng vật lý 60 Hz. Chỉ gửi lệnh ga và lái kể từ vạch xuất phát.
    const results = [];
    for (let n=1;n<=5;n++) {
      restart(n);
      keys.add("ArrowUp");
      let aimX = 0;
      for (let frame=0;frame<9000 && mode==="race";frame++) {
        const near = traffic.map(v=>v.userData).filter(t=>t.ready && !t.done && t.ahead<40);
        const free = [-4.2,0,4.2].filter(x=>!near.some(t=>Math.abs(t.lane-x)<2.26));
        if (free.length && !free.includes(aimX))
          aimX = free.sort((a,b)=>Math.abs(a-aimX)-Math.abs(b-aimX))[0];
        keys.delete("ArrowLeft");
        keys.delete("ArrowRight");
        const dx = aimX - player.position.x - .12*sideSpeed;
        if (Math.abs(dx)>.15) keys.add(dx<0?"ArrowLeft":"ArrowRight");
        update(1/60);
      }
      check(mode==="end" && dist===finishLine() && by("detail").querySelector(".memory"),
        "Không hoàn thành màn " + n + " sau " + time + " giây");
      check(by("percent").textContent==="100%" && by("distance").textContent==="0", "Đích");
      results.push({level, dist, passed, hits, time: time.toFixed(1)});
    }
    return results;
  });
  console.table(report);
  await click("homeBtn");
  await load("slides");
  await key("f");
  await page.waitForFunction(() => !!document.fullscreenElement);
  for (let i=0;i<15;i++) {
    if (i) await key("ArrowRight");
    await page.waitForFunction(index => page===index, i);
    await page.evaluate(()=>new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  }
  await key("f");
  await page.waitForFunction(() => !document.fullscreenElement);
  assert.deepEqual(errors, []);
  console.log("OK · game và 15 slide");
}
(async () => {
  const browser = await chromium.launch({channel:"chrome",headless:true,args:["--enable-gpu","--mute-audio"]});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
