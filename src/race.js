// Cập nhật vật lý theo giây. Mỗi xe chỉ được tính điểm vượt hoặc va chạm một lần.
function score() {
  return Math.max(
    0,
    Math.floor(dist) +
      passed * 100 -
      hits * 150 +
      (dist >= 2000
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
  dist = Math.min(2000, dist + velocity * dt);
  const manual = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
  const desired =
    manual ||
    (handReady && gesture !== "Phanh"
      ? THREE.MathUtils.clamp((handX - player.position.x) * 0.75, -1, 1)
      : 0);
  steering += (desired - steering) * Math.min(1, dt * 12);
  player.position.x = THREE.MathUtils.clamp(
    player.position.x + steering * dt * 9,
    -4.95,
    4.95,
  );
  player.rotation.y = -steering * 0.13;
  player.rotation.z = -steering * 0.048;
  keepClear(dt);
  for (const o of traffic) {
    const t = o.userData;
    t.ahead -= (velocity - t.speed) * dt;
    const reach = 2.32 + t.length / 2;

    if (
      !t.done &&
      Math.abs(t.ahead) < reach &&
      Math.abs(player.position.x - t.lane) < 0.98 + t.width / 2
    ) {
      t.done = true;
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
    if (t.ahead < -18) recycle(o);
    o.position.set(center(t.ahead) + t.lane, 0, -t.ahead);
    o.rotation.y = -Math.atan(center(t.ahead + 1) - center(t.ahead));
  }
  if (flash <= 0) by("status").textContent = "";
  by("stats").textContent =
    "M" +
    level +
    " · " +
    Math.floor(dist) +
    " m · " +
    Math.max(0, limits[level - 1] - time).toFixed(1) +
    " s · " +
    score() +
    " đ";
  by("speed").textContent = Math.round(velocity * 3.6) + " km/h";
  by("note").textContent = "SHIFT · NITRO " + Math.floor(nitro) + "%";
  by("bar").style.width = dist / 20 + "%";
  by("pad").lastElementChild.textContent = "N " + Math.floor(nitro);
  if (dist === 2000) finishRace();
}
