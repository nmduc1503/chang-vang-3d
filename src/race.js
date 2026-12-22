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
  const previous=velocity;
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
  // Lọc góc lái và vận tốc ngang riêng để mô phỏng độ bám theo tốc độ.
  const fast=THREE.MathUtils.smoothstep(velocity,30,65);
  steering+=(desired-steering)*(1-Math.exp(-dt*19));
  const grip=(9.45-1.3*fast)*tuning.sensitivity/100;
  sideSpeed+=(steering*grip-sideSpeed)*(1-Math.exp(-dt*(18-6*fast)));
  recoil*=Math.exp(-dt*6);
  player.position.x=THREE.MathUtils.clamp(player.position.x+(sideSpeed+recoil)*dt,-4.95,4.95);
  const calm=tuning.calm||viewIndex===1;
  const yaw=-Math.atan2(sideSpeed,Math.max(28,velocity))*(calm?.23:.68);
  player.rotation.y+=(yaw-player.rotation.y)*(1-Math.exp(-dt*18));
  const lean=(steering-sideSpeed/grip)*.045+steering*.015;
  player.rotation.z+=((calm?.38:1)*lean-player.rotation.z)*(1-Math.exp(-dt*14));
  const load=dt ? (velocity-previous)/dt : 0;
  pitch+=((calm?0:load*.00047-impactTime*.067)-pitch)*(1-Math.exp(-dt*11));
  player.rotation.x=pitch;

  for (const o of traffic) {
    const t = o.userData;
    if (!t.ready) {
      o.visible = false;
      continue;
    }
    flow(o,dt);
    t.ahead -= (velocity - t.speed) * dt;
    o.visible = t.ahead < 135 && (t.ahead >= -9 || viewIndex === 1 || !t.done);
    const reach = 2.32 + t.length / 2;

    if (!t.done && Math.abs(t.ahead)<reach &&
      Math.abs(player.position.x-t.lane)<.98+t.width/2) collision(t,reach);
    if (t.hit && Math.abs(t.ahead)<reach && Math.abs(player.position.x-t.lane)<.98+t.width/2) {
      const side=t.push;
      const gap=.98+t.width/2+.015;
      if (t.ahead >= reach-.8) {
        t.ahead=reach+.01;
        velocity=Math.min(velocity,t.speed);
      } else {
        player.position.x=THREE.MathUtils.clamp(t.lane+side*gap,-4.95,4.95);
        t.lane=player.position.x-side*gap;
      }
    }
    if (!t.done && t.ahead < -reach) {
      t.done = true;
      passed++;
      raceEvent(false);
      sound?.pass(t.lane - player.position.x);
    }
    if (t.ahead < -52) recycle(o);
    if (!o.visible) continue;
    trafficDetail(o, t.ahead);
    o.position.set(center(t.ahead) + t.lane, 0, -t.ahead);
    o.rotation.y = t.yaw-Math.atan(center(t.ahead + 1) - center(t.ahead));
  }
  drawInstruments(dt);
  if (dist === finishLine()) finishRace();
}
