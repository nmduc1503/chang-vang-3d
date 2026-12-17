// Cập nhật vật lý theo giây. Mỗi xe chỉ được tính điểm vượt hoặc va chạm một lần.
function score() {
  return Math.max(
    0,
    Math.floor(dist) +
      passed * 100 -
      hits * 150 +
      (dist >= finishLine()
        ? Math.max(0, Math.floor(limits[level - 1] - time)) * 10
        : 0),
  );
}
function update(dt) {
  time += dt;
  flash -= dt;
  boost =
    (keys.has("Shift") || gesture === "Nitro") &&
    nitro > 0 &&
    !(keys.has("ArrowDown") || gesture === "Phanh");
  nitro = Math.max(
    0,
    Math.min(
      100,
      nitro +
        dt * (boost ? -30 : keys.has("Shift") || gesture === "Nitro" ? 0 : 13),
    ),
  );
  const target =
    keys.has("ArrowDown") || gesture === "Phanh"
      ? 12
      : boost
        ? 65
        : keys.has("ArrowUp") || gesture === "Tăng ga"
          ? 50
          : 27;
  velocity +=
    Math.sign(target - velocity) *
    Math.min(Math.abs(target - velocity), dt * (boost ? 30 : 19));
  dist = Math.min(finishLine(), dist + velocity * dt);
  const manual = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
  const desired =
    manual ||
    (handReady && gesture !== "Phanh" && gesture !== "Đổi góc"
      ? THREE.MathUtils.clamp((handX - player.position.x) * 0.75, -1, 1)
      : 0);
  steering += (desired - steering) * (1 - Math.exp(-dt * 13));
  player.position.x = THREE.MathUtils.clamp(
    player.position.x + steering * dt * 9,
    -4.95,
    4.95,
  );
  player.rotation.y = -steering * (viewIndex === 1 ? 0.046 : 0.13);
  player.rotation.z = -steering * (viewIndex === 1 ? 0.012 : 0.048);

  for (const o of traffic) {
    const t = o.userData;
    if (!t.ready) {
      o.visible = false;
      continue;
    }
    t.ahead -= (velocity - t.speed) * dt;
    if (!t.done) o.visible = t.ahead < 135;
    if (t.ahead < -9) o.visible = viewIndex === 1 && !t.hit;
    const reach = 2.32 + t.length / 2;

    if (
      !t.done &&
      Math.abs(t.ahead) < reach &&
      Math.abs(player.position.x - t.lane) < 0.98 + t.width / 2
    ) {
      t.hit = t.done = true;
      velocity = 14;
      hits++;
      flash = 0.78;
      by("status").textContent = "−150";
      o.visible = false;
    }
    if (!t.done && t.ahead < -reach) {
      t.done = true;
      passed++;
      flash = 0.62;
      by("status").textContent = "+100";
    }
    if (t.ahead < -52) recycle(o);
    o.position.set(center(t.ahead) + t.lane, 0, -t.ahead);
    o.rotation.y = -Math.atan(center(t.ahead + 1) - center(t.ahead));
  }
  if (flash <= 0) by("status").textContent = "";
  by("raceLevel").textContent = "M" + level;
  by("remaining").textContent =
    Math.max(0, limits[level - 1] - time).toFixed(1) + " s";
  by("overtakes").textContent = passed + "/" + goals[level - 1];
  by("points").textContent = score();
  by("distance").textContent = Math.floor(dist) + " m";
  by("speed").textContent = Math.round(velocity * 3.6);
  by("note").textContent = "NITRO   " + Math.floor(nitro) + "%";
  by("note").style.setProperty("--fill", nitro + "%");
  by("bar").style.width = (100 * dist) / finishLine() + "%";
  by("pad").lastElementChild.textContent = "N " + Math.floor(nitro);
  if (dist === finishLine()) finishRace();
}
