// Ba tọa độ ghế được đo theo mô hình sau khi đặt bánh lên đường.
const seats = [
  [-0.3, 0.235, 0.002, 0.73, 0.792, -0.063],
  [-0.4, 0.207, 0.073, 0.87, 0.856, -0.085],
  [-0.35, 0.32, 0.154, 1, 1.068, 0.045],
];
const driverSeat = new THREE.Group(),
  drivers = {},
  portraitScene = new THREE.Scene(),
  portraitCam = new THREE.PerspectiveCamera(34, 1, 0.02, 9);
let fitting = false,
  viewIndex = 0;
const profile = {
  pilot: "huy",
  accent: "#ffcf50",
  hairdo: "natural",
  room: "pit",
  sex: "male",
  outfit: "touring",
  hair: "#372220",
  shirt: "#df4334",
  pants: "#27364b",
};
try {
  Object.assign(profile, JSON.parse(localStorage.getItem("cv-pilot") || "{}"));
} catch {}
// Các hồ sơ dùng hai bộ xương gốc. Tỉ lệ hàm và gò má thay đổi ở tư thế nghỉ.
const pilotRoster = [
  ["huy", "Huy", "male", "touring", "natural", "#372220", "#df4334", "#27364b", "#ffcf50", 0, 0],
  ["lam", "Lam", "female", "sprint", "natural", "#251c22", "#186e86", "#132634", "#72ffcf", -.55, .35],
  ["khoi", "Khôi", "male", "grid", "cap", "#241d19", "#224a9c", "#142033", "#f6f6f2", 1, .9],
  ["mai", "Mai", "female", "touring", "bun", "#6b3322", "#f1e4cd", "#2d3739", "#ce283d", .88, .56],
  ["nam", "Nam", "male", "sprint", "crop", "#754331", "#242332", "#494555", "#ff6526", -.86, -.65],
  ["yen", "Yến", "female", "grid", "cap", "#211918", "#822f51", "#291d30", "#ffb492", -.25, -.86],
].map(([pilot,name,sex,outfit,hairdo,hair,shirt,pants,accent,jaw,cheek]) =>
  ({pilot,name,sex,outfit,hairdo,hair,shirt,pants,accent,jaw,cheek}));
const activePilot = () => pilotRoster.find(p => p.pilot === profile.pilot && p.sex === profile.sex)
  || pilotRoster.find(p => p.sex === profile.sex) || pilotRoster[0];
const racingFits = ["touring", "sprint", "grid"];
function pilotOutfit() {
  if (profile.outfit === "touring") return "shirt";
  if (profile.outfit === "sprint" || profile.outfit === "grid") return "tee";
  return profile.outfit;
}
const point = (o) => o.getWorldPosition(new THREE.Vector3());
function rigDriver(body) {
  const group = new THREE.Group();
  group.add(body);
  body.rotation.y = Math.PI;
  const bone = (name) => body.getObjectByName("mixamorig" + name);
  const hips = bone("Hips"),
    head = bone("Head");
  body.updateMatrixWorld(true);
  const unit = 0.71 / (point(head).y - point(hips).y);
  body.scale.multiplyScalar(unit);
  body.position.sub(point(hips));
  function aim(a, b, x, y, z) {
    const joint = bone(a),
      end = bone(b);
    const turn = new THREE.Quaternion().setFromUnitVectors(
      point(end).sub(point(joint)).normalize(),
      new THREE.Vector3(x, y, z).normalize(),
    );
    joint.quaternion.copy(
      joint.parent
        .getWorldQuaternion(new THREE.Quaternion())
        .invert()
        .multiply(turn)
        .multiply(joint.getWorldQuaternion(new THREE.Quaternion())),
    );
  }
  const rig = { bone, aim, standing: [], driving: [] };
  group.userData.rig = rig;
  for (const s of ["Left", "Right"]) {
    const d = s === "Left" ? -1 : 1;
    aim(s + "UpLeg", s + "Leg", d * 0.09, -1, -0.055);
    aim(s + "Leg", s + "Foot", d * 0.035, -1, 0.065);
    aim(s + "Arm", s + "ForeArm", d * 0.235, -1, 0.065);
    aim(s + "ForeArm", s + "Hand", -d * 0.095, -1, -0.23);
    aim(s + "Hand", s + "HandMiddle1", -0.08 * d, -1, -0.115);
  }
  body.traverse((o) => {
    if (o.isBone) rig.standing.push([o, o.quaternion.clone()]);
  });
  rig.floor =
    Math.min(point(bone("LeftFoot")).y, point(bone("RightFoot")).y) - 0.085;
  for (const s of ["Left", "Right"]) {
    const dir = s === "Left" ? -1 : 1;
    aim(s + "UpLeg", s + "Leg", dir * 0.15, 0.11, -1);
    aim(s + "Leg", s + "Foot", 0, -0.64, -1);
    aim(s + "Arm", s + "ForeArm", dir * 0.23, -0.83, -1);
    aim(s + "ForeArm", s + "Hand", -dir * 0.36, 0.56, -1);
    aim(s + "Hand", s + "HandMiddle1", -dir * 0.32, 0.6, -1);
  }
  rig.driving = rig.standing.map(([o]) => [o, o.quaternion.clone()]);
  body.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.frustumCulled = false;
      o.material = o.material.clone();
      o.material.roughness = 0.78;
    }
  });
  preparePilotFabric(group);
  // Tóc nam nằm trên cùng bản đồ màu với da. Chỉ nhuộm vùng tóc tối.
  const face = body.getObjectByName("Body");
  if (face?.material) {
    const tint = new THREE.Color(profile.hair);
    group.userData.hair = tint;
    const faceShape = group.userData.faceShape =
      new THREE.Vector3(0, 0, body.getObjectByName("Hair") ? 1.533 : 1.605);
    face.material.roughness = .66;
    face.material.onBeforeCompile = (shader) => {
      shader.uniforms.faceShape = { value: faceShape };
      shader.vertexShader = "uniform vec3 faceShape;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>", `#include <begin_vertex>
        float faceY = position.y - faceShape.z;
        float jaw = 1. - smoothstep(.008,.067,abs(faceY));
        float cheek = 1. - smoothstep(.006,.048,abs(faceY-.064));
        float facial = smoothstep(-.035,.020,position.z);
        transformed.x *= 1. + facial * (jaw * faceShape.x * .126 + cheek * faceShape.y * .074);
        transformed.z += facial * jaw * faceShape.x * .005;`);

      shader.uniforms.hairTint = { value: tint };
      shader.fragmentShader =
        "uniform vec3 hairTint;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
 float luma=dot(diffuseColor.rgb,vec3(.299,.587,.114));
 vec2 uvHair=vMapUv;
 float side=abs(uvHair.x-.50);
 float edge=mix(.098,.30,smoothstep(.04,.34,side));
 float hairline=(1.-smoothstep(edge-.022,edge+.022,uvHair.y))*smoothstep(.128,.20,side+max(.0,.13-uvHair.y)*1.8);
 hairline=max(hairline,1.-smoothstep(.078,.125,uvHair.y));
 hairline=max(hairline,smoothstep(.30,.35,side)*(1.-smoothstep(.36,.44,uvHair.y)));
 diffuseColor.rgb=mix(diffuseColor.rgb,hairTint*(.56+min(luma*3.,1.2)),hairline);`,
        );
    };
  }
  return group;
}
function fitDriver() {
  const model = drivers[profile.sex];
  if (!model) return;
  driverSeat.clear();
  driverSeat.add(model);
  const [x, y, z, k] = seats[selected];
  driverSeat.position.set(x, y, z);
  driverSeat.scale.setScalar(k);
  if (fitting) {
    portraitScene.add(driverSeat);
    driverSeat.position.set(0, 0, 0);
    driverSeat.scale.setScalar(1);
  } else (mode === "menu" ? studio : player).add(driverSeat);
  const rig = model.userData.rig;
  if (fitting) {
    for (const n of ["Body", "Hair"]) {
      const part = model.getObjectByName(n);
      if (part) part.visible = true;
    }
  }
  for (const [joint, q] of fitting ? rig.standing : rig.driving)
    joint.quaternion.copy(q);
  if (fitting) {
    pilotShadow.position.y = rig.floor;
    pilotFloor.position.y = rig.floor - 0.004;
  }
  const person = activePilot();
  model.userData.faceShape?.setX(person.jaw).setY(person.cheek);
  const outfit = pilotOutfit();
  model.userData.cloth.design.value = racingFits.indexOf(profile.outfit) + 1;
  model.userData.cloth.accent.value.set(profile.accent);
  stylePilot(model);
  model.userData.hair?.set(profile.hair);
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name === "Trousers")
      o.visible = ["tee", "shirt"].includes(outfit);
    if (/^(Skin|Top|Outfit)_/.test(o.name))
      o.visible = o.name.endsWith(outfit);
    const color =
      o.name === "Hair"
        ? profile.hair
        : o.name === "Trousers"
          ? profile.pants
          : /^(Top_|Outfit_formal)/.test(o.name)
            ? profile.shirt
            : null;
    if (color)
      o.material.color
        .set(color)
        .multiplyScalar(o.name === "Hair" ? 2.3 : 0.94);
  });
  lastStudioFrame = "";
}
const panelFit = document.createElement("section");
panelFit.id = "fitting";
panelFit.hidden = true;
panelFit.innerHTML = `<small>CHẠNG VẠNG　 /　 ĐỘI ĐUA</small><h2>Tay đua</h2>
<div id="pilotRoster" role="group" aria-label="Chọn hồ sơ tay đua"></div>
<p>Kéo để xoay · Cuộn để thu phóng</p>
<label>Kiểu người<select id="sex"><option value="male">Nam</option><option value="female">Nữ</option></select></label>
<label>Trang phục<select id="outfit"><option value="touring">Áo đội đua</option><option value="sprint">Áo thể thao</option><option value="grid">Áo cờ ca rô</option><option value="shirt">Sơ mi</option><option value="tee">Áo thun</option><option value="formal">Vest</option><option value="original">Đường phố</option></select></label>
<label>Kiểu tóc<select id="hairdo"><option value="natural">Tự nhiên</option><option value="crop">Tóc ngắn</option><option value="bun">Búi cao</option><option value="cap">Mũ đội đua</option></select></label>
<label>Không gian<select id="room"><option value="pit">Phòng thay đồ</option><option value="team">Đội đua</option><option value="garage">Xưởng xe</option></select></label>
<div id="pilotColors"><label>Tóc<input type="color" id="hair"></label><label>Áo<input type="color" id="shirt"></label><label>Quần<input type="color" id="pants"></label><label>Viền<input type="color" id="accent"></label></div><div id="angles"><button id="frontFit">Trước</button><button id="sideFit">Ngang</button><button id="backFit">Sau</button><button id="spinFit">Xoay</button><button id="zoomFit">Cận mặt</button></div><button id="readyFit">Lưu và về sảnh　→</button>`;
document.body.append(panelFit);
const pilotInputs = panelFit.querySelectorAll("input,select");
function showPilotOptions() {
  for (const el of pilotInputs) if (el.value !== profile[el.id]) el.value = profile[el.id];
  const person = activePilot();
  for (const el of by("pilotRoster").children)
    el.setAttribute("aria-pressed", String(person.pilot === el.dataset.pilot));
  by("accent").closest("label").hidden = !racingFits.includes(profile.outfit);
}
function applyPilot() {
  showPilotOptions();
  fitDriver();
  try {
    localStorage.setItem("cv-pilot", JSON.stringify(profile));
  } catch {}
}
for (const person of pilotRoster) {
  const option = document.createElement("button");
  option.textContent = person.name;
  option.dataset.pilot = person.pilot;
  option.style.setProperty("--jersey", person.shirt);
  option.style.setProperty("--piping", person.accent);
  option.onclick = () => {
    for (const key of ["pilot","sex","outfit","hairdo","hair","shirt","pants","accent"])
      profile[key] = person[key];
    applyPilot();
  };
  by("pilotRoster").append(option);
}
for (const el of pilotInputs) {
  el.oninput = () => {
    profile[el.id] = el.value;
    if (el.id === "sex") profile.pilot = activePilot().pilot;
    applyPilot();
  };
}
showPilotOptions();
portraitScene.background = new THREE.Color(0x141c27);
portraitScene.add(new THREE.HemisphereLight(0xfff8ea, 0x7694b4, 1.25));
for (const [x, y, z, c] of [
  [-2, 3, -3, 0xfff4e3],
  [2, 2, 2, 0x99ccff],
]) {
  const lamp = new THREE.DirectionalLight(c, 2.6);
  lamp.position.set(x, y, z);
  portraitScene.add(lamp);
}
by("fit").onclick = () => {
  fitting = true;
  wardrobeZoom = 1;
  by("zoomFit").textContent = "Cận mặt";
  portraitYaw = -.15;
  showPilotOptions();
  panelFit.hidden = false;
  document.body.classList.add("editing");
  fitDriver();
};
function closeFitting() {
  if (!fitting) return;
  driverSeat.rotation.y = 0;
  autoSpin = false;
  fitting = false;
  panelFit.hidden = true;
  document.body.classList.remove("editing");
  fitDriver();
}
by("readyFit").onclick = closeFitting;
function renderFitting() {
  const wide = innerWidth > 720;
  portraitCam.aspect = innerWidth / innerHeight;
  const range = (wide ? 3.84 : 7.9) * wardrobeZoom;
  if (autoSpin) portraitYaw += Math.min(0.07, clock - lastPortraitTime) * 0.56;
  lastPortraitTime = clock;
  driverSeat.rotation.y = portraitYaw;
  const close = THREE.MathUtils.clamp((1 - wardrobeZoom) / .68, 0, 1);
  portraitCam.position.set(0, 0.16 + close * .66, -range);
  animatePilot(true);

  portraitCam.lookAt(0, -.04 + close * .79, 0);
  portraitCam.setViewOffset(
    innerWidth,
    innerHeight,
    wide ? -0.17 * innerWidth : 0,
    wide ? 0 : 0.239 * innerHeight,
    innerWidth,
    innerHeight,
  );
  renderer.render(portraitScene, portraitCam);
}
const labels = ["Ngoài xe", "Buồng lái"];
function switchView(i) {
  if (i !== 0 && i !== 1) return;
  if (mode==="race" && viewIndex!==i && !tuning.calm)
    canvas.animate([{opacity:.72},{opacity:1}],{duration:135,easing:"ease-out"});
  viewIndex = i;
  if (mode === "race" || mode === "paused") saveView(i);
  by("look").textContent = labels[i] + " · C";
  if (!i) {
    chaseTargets(cam.position, focus);
    cam.fov = chaseFov();
    offset = vertical = 0;
  }
}
by("look").onclick = () => switchView(1 - viewIndex);
addEventListener("keydown", (e) => {
  if (e.code === "Escape" && fitting) closeFitting();
  if (mode !== "race" || e.repeat) return;
  if (e.code === "KeyC") by("look").click();
  if (/^Digit[12]$/.test(e.code)) switchView(Number(e.code.slice(-1)) - 1);
});
function driveCamera(active) {
  const cockpit = active && viewIndex === 1;
  driverSeat.visible = true;
  const person = drivers[profile.sex];
  if (person) {
    for (const name of ["Body", "Hair"]) {
      const part = person.getObjectByName(name);
      if (part)
        part.visible =
          !cockpit && (name !== "Hair" || profile.hairdo === "natural");
    }
    if (person.userData.style)
      person.userData.style.visible = !cockpit && profile.hairdo !== "natural";
    animatePilot(false);
  }
  cam.near = cockpit ? 0.025 : 0.1;
  if (active && viewIndex) {
    const [x, , , , y, z] = seats[selected];
    if (cockpit) {
      cam.position
        .set(x, y, z)
        .applyQuaternion(player.quaternion)
        .add(player.position);
      // Giữ mắt và vô lăng cùng hệ tọa độ khi xe nghiêng.
      cam.quaternion.copy(player.quaternion);
      cam.rotateX(-Math.atan(1.17 / (12 + z)));
      cam.fov = !deck && innerWidth < innerHeight ? 93 : 68;
      if (mode === "race" || mode === "paused") cam.fov = baseFov(1);
    }
  }
  cam.updateProjectionMatrix();
}
const prep = document.createElement("div");
prep.id = "prep";
prep.textContent = "Đang chuẩn bị xe và đường đua…";
showroom.append(prep);
let queuedStart = false;
async function initDrivers() {
  try {
    await prepareGrid();
  } catch (error) {
    console.warn("Chưa tải đủ tài nguyên dự phòng", error);
  } finally {
    window.raceWarm = true;
    if(!deck){by("watchIntro").disabled=false;by("watchIntro").textContent="▶　Xem phim";}
    prep.remove();
    if (queuedStart) {
      queuedStart = false;
      by("go").textContent = "Đua ngay";
      start();
    }
  }
}
async function prepareGrid() {
  await Promise.all([
    ...fleetLoading, prepareCar(1), prepareCar(2),
    ...(deck ? ["male"] : ["male", "female"]).map(async (sex) => {
      const gltf = await new GLTFLoader().parseAsync(
        decode(sex + "Data").buffer,
        "",
      );
      drivers[sex] = rigDriver(gltf.scene);
      if (deck) profile.sex = "male";
      fitDriver();
    }),
  ]);
  if (deck) { if(typeof deckCar==="function")deckCar(); return; }
  // Chuẩn bị vật liệu trước khi người chơi tăng ga.
  const wait = () =>
    new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  await wait();
  // Chia tải biên dịch ba buồng lái qua nhiều khung hình.
  if (mode !== "menu") return;

  const warm = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 260);
  warm.position.set(0, 2.4, 6);
  warm.lookAt(0, 1, -9);
  prepareFleet();
  for (const o of traffic) {
    const t = o.userData;
    trafficDetail(o, t.ahead);
    o.position.set(center(t.ahead) + t.lane, 0, -t.ahead);
  }
  road();
  travel();
  moveWorld(0);
  illuminate(daylight(), 0);
  // Vẽ vào cùng định dạng màu với khung đua, sau đó phủ lại sảnh trước khi trình duyệt hiển thị.
  // Chỉ biên dịch và tải bộ đệm, không tô kín màn hình nhiều lần.
  const draw = (target, camera) => {
    renderer.setScissor(0, 0, 8, 8);
    renderer.setScissorTest(true);
    try { renderer.render(target, camera); }
    finally { renderer.setScissorTest(false); }
  };
  // Nạp cả hai bộ xương, tóc và chất liệu trước khi cho chọn tay đua.
  if (!fitting) {
    const saved={...profile};
    try {
      fitting=true;
      portraitCam.position.set(0,.16,-3.84);
      portraitCam.lookAt(0,0,0);
      for(const sex of ["male","female"]){
        profile.sex=sex;
        fitDriver();
        const hidden=[];
        drivers[sex].traverse(o=>{ if(!o.visible){hidden.push(o);o.visible=true;} });
        try { draw(portraitScene,portraitCam); }
        finally { for(const o of hidden)o.visible=false; }
      }
    } finally {
      Object.assign(profile,saved);
      fitting=false;
      fitDriver();
      lastStudioFrame="";
      renderStudio(0);
    }
  }
  // Tải cả lưới gần và xa trước khi xe đầu tiên đi qua ngưỡng đổi chi tiết.
  for (const depth of [18,75]) {
    for(const o of traffic){
      o.visible=true;
      trafficDetail(o,depth);
      o.position.set(0,0,-depth);
    }
    draw(scene,warm);
  }
  for(const o of traffic){
    const t=o.userData;
    o.visible=t.ahead<135 && t.ready;
    trafficDetail(o,t.ahead);
    o.position.set(center(t.ahead)+t.lane,0,-t.ahead);
  }
  indicators.count=1;
  sparks.visible=true;
  draw(scene,warm);
  indicators.count=0;
  sparks.visible=false;
  for (const car of cars) {
    const group = new THREE.Group(),
      copy = car.object.clone(true);
    group.add(copy);
    for (const obj of car.parts)
      if (obj !== car.object && obj !== car.cabin && !obj.parent)
        group.add(obj.clone(true));

    studio.add(group);
    draw(studio, viewer);
    scene.add(group);
    if (!exhaust.parent) {
      group.add(exhaust);
      exhaust.visible = true;
    }
    if (!fitting) group.add(driverSeat);
    draw(scene,warm);
    // Khởi tạo cả hai đích kết xuất trước khi nhận phím đổi góc.
    if(car===cars[0]) {
    group.visible = false;
    const savedLevel = level;
    try {
      renderMirror();
      level = 2;
      road();
      travel();
      moveWorld(0);
      renderMirror();
    } finally {
      level = savedLevel;
      road();
      travel();
      moveWorld(0);
    }
    group.visible = true;
    }
    const parent = car.cabin.parent,
      visibility = car.cabin.visible;
    group.add(car.cabin);
    car.cabin.visible = true;
    drawDashboard(car);
    draw(scene, warm);
    const [sx, , , , sy, sz] = seats[cars.indexOf(car)];
    const inside = new THREE.PerspectiveCamera(68, viewer.aspect, 0.025, 350);
    inside.position.set(sx, sy, sz);
    inside.rotation.x = -0.097;
    if(car===cars[selected]) {
      renderer.render(scene,warm);
      renderer.render(scene,inside);
    } else draw(scene, inside);
    car.cabin.removeFromParent();
    parent?.add(car.cabin);
    car.cabin.visible = visibility;
    if (driverSeat.parent === group) studio.add(driverSeat);
    if (exhaust.parent === group) {
      exhaust.removeFromParent();
      exhaust.visible = false;
    }
    group.removeFromParent();
    lastStudioFrame = "";
    renderStudio(0);
    await wait();
  }
}
