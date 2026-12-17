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
  hairdo: "natural",
  room: "pit",
  sex: "male",
  outfit: "shirt",
  hair: "#372220",
  shirt: "#df4334",
  pants: "#27364b",
};
try {
  Object.assign(profile, JSON.parse(localStorage.getItem("cv-pilot") || "{}"));
} catch {}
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
  // Tóc nam nằm trên cùng bản đồ màu với da. Chỉ nhuộm vùng tóc tối.
  const face = body.getObjectByName("Body");
  if (face?.material) {
    const tint = new THREE.Color(profile.hair);
    group.userData.hair = tint;
    face.material.onBeforeCompile = (shader) => {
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
  stylePilot(model);
  model.userData.hair?.set(profile.hair);
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name === "Trousers")
      o.visible = ["tee", "shirt"].includes(profile.outfit);
    if (/^(Skin|Top|Outfit)_/.test(o.name))
      o.visible = o.name.endsWith(profile.outfit);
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
panelFit.innerHTML = `<small>CHẠNG VẠNG　 /　 HỒ SƠ</small><h2>Tay đua</h2><p>Kéo để xoay · Cuộn để thu phóng</p>
<label>Nhân vật<select id="sex"><option value="male">Nam</option><option value="female">Nữ</option></select></label>
<label>Trang phục<select id="outfit"><option value="shirt">Sơ mi</option><option value="tee">Áo thun</option><option value="formal">Vest</option><option value="original">Đường phố</option></select></label>
<label>Kiểu tóc<select id="hairdo"><option value="natural">Tự nhiên</option><option value="crop">Tóc ngắn</option><option value="bun">Búi cao</option><option value="cap">Mũ đội đua</option></select></label>
<label>Không gian<select id="room"><option value="pit">Phòng thay đồ</option><option value="team">Đội đua</option><option value="garage">Xưởng xe</option></select></label>
<label>Màu tóc<input type="color" id="hair"></label><label>Màu áo<input type="color" id="shirt"></label><label>Màu quần<input type="color" id="pants"></label><div id="angles"><button id="frontFit">Trước</button><button id="sideFit">Ngang</button><button id="backFit">Sau</button><button id="spinFit">Xoay</button></div><button id="readyFit">Lưu và về sảnh　→</button>`;
document.body.append(panelFit);
for (const el of panelFit.querySelectorAll("input,select")) {
  el.value = profile[el.id];
  el.oninput = () => {
    profile[el.id] = el.value;
    fitDriver();
    try {
      localStorage.setItem("cv-pilot", JSON.stringify(profile));
    } catch {}
  };
}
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
  const range = (wide ? 4.07 : 7.9) * wardrobeZoom;
  if (autoSpin) portraitYaw += Math.min(0.07, clock - lastPortraitTime) * 0.56;
  lastPortraitTime = clock;
  driverSeat.rotation.y = portraitYaw;
  portraitCam.position.set(0, 0.2, -range);
  animatePilot(true);

  portraitCam.lookAt(0, -0.074 + (1 - wardrobeZoom) * 1.24, 0);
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
  viewIndex = i;
  by("look").textContent = labels[i] + " · C";
  if (!i) {
    cam.position.set(player.position.x * 0.69, 2.41, 6.05);
    focus.set(player.position.x * 0.68, 0.92, -9);
    cam.fov = 55;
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
  if (active && viewIndex === 0 && selected === 0) {
    cam.position.z = 5.25;
    cam.position.y = 2.16;
  }
  if (active && viewIndex === 0 && selected === 2) {
    cam.position.z = 5.64;
    cam.position.y = 2.26;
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
      cam.fov = innerWidth < innerHeight ? 93 : 68;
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
    prep.remove();
    if (queuedStart) {
      queuedStart = false;
      by("go").textContent = "Đua ngay";
      start();
    }
  }
}
async function prepareGrid() {
  await Promise.all(
    (deck ? ["male"] : ["male", "female"]).map(async (sex) => {
      const gltf = await new GLTFLoader().parseAsync(
        decode(sex + "Data").buffer,
        "",
      );
      drivers[sex] = rigDriver(gltf.scene);
      if (deck) profile.sex = "male";
      fitDriver();
    }),
  );
  if (deck) return;
  // Chuẩn bị vật liệu trước khi người chơi tăng ga.
  const wait = () =>
    new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  await wait();
  for (const i of [2, 1]) {
    if (mode !== "menu") return;
    await prepareCar(i);
    await wait();
  }
  if (mode !== "menu") return;

  const warm = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 260);
  warm.position.set(0, 2.4, 6);
  warm.lookAt(0, 1, -9);
  prepareFleet();
  for (const o of traffic) {
    const t = o.userData;
    o.position.set(center(t.ahead) + t.lane, 0, -t.ahead);
  }
  road();
  travel();
  moveWorld(0);
  illuminate(daylight(), 0);
  // Vẽ vào cùng định dạng màu với khung đua, sau đó phủ lại sảnh trước khi trình duyệt hiển thị.
  const draw = (target, camera) => renderer.render(target, camera);
  for (const car of cars) {
    if (mode !== "menu") break;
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
    // Khởi tạo cả hai đích kết xuất trước khi nhận phím đổi góc.
    if (car === cars[0]) {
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
    draw(scene, inside);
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
