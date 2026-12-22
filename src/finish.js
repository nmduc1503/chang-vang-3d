// Tư thế đứng tách khỏi tư thế lái. Các chuyển động nhỏ bám theo thời gian thực.
const pilotFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x202632, roughness: 0.78 }),
);
pilotFloor.rotation.x = -Math.PI / 2;
const pilotShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.45, 1.13),
  new THREE.MeshBasicMaterial({
    map: contact.map,
    color: 0x000000,
    transparent: true,
    opacity: 1,
    depthWrite: false,
  }),
);
pilotShadow.rotation.x = -Math.PI / 2;
portraitScene.add(pilotFloor, pilotShadow);
portraitScene.fog = new THREE.Fog(0xb9c5cf, 10, 18);
let portraitYaw = -0.24,
  spinStart = null;
canvas.addEventListener("pointerdown", (e) => {
  if (fitting) {
    autoSpin = false;
    spinStart = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (fitting && spinStart !== null) {
    portraitYaw -= (e.clientX - spinStart) * 0.009;
    spinStart = e.clientX;
  }
});
canvas.addEventListener("lostpointercapture", () => (spinStart = null));
function animatePilot(standing) {
  const rig = drivers[profile.sex]?.userData.rig;
  if (!rig) return;
  const t = reducedMotion.matches ? 0 : clock,
    rest = standing ? rig.standing : rig.driving;
  for (const [joint, q] of rest) joint.quaternion.copy(q);
  const bone = rig.bone;
  if (standing) {
    bone("Spine2").rotateX(0.017 * Math.sin(2.4 * t));
    bone("Head").rotateY(0.105 * Math.sin(t * 0.85));
    bone("Head").rotateX(0.03 * Math.sin(t * 1.7));
    bone("Spine").rotateZ(0.015 * Math.sin(t * 1.15));
    for (const side of ["Left", "Right"]) {
      bone(side + "Arm").rotateZ(
        0.025 * Math.sin(1.85 * t + (side === "Left" ? 0 : 2)),
      );
      for (const f of ["Index", "Middle", "Ring", "Pinky"])
        bone(side + "Hand" + f + "2")?.rotateX(0.21);
    }
  } else {
    bone("Head").rotateY(-steering * 0.19);
    bone("Spine2").rotateZ(steering * 0.046);
    gripWheel(rig);
  }
}
const rearTarget = new THREE.WebGLRenderTarget(384, 104);
rearTarget.texture.colorSpace = THREE.SRGBColorSpace;
rearTarget.texture.repeat.x = -1;
rearTarget.texture.offset.x = 1;
const mirrorCam = new THREE.PerspectiveCamera(32, 384 / 104, 0.15, 350);
let mirrorTime = -1;
function surface(parent, w, h, xyz, mat, angle = 0) {
  const obj = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  obj.position.fromArray(xyz);
  obj.rotation.y = angle;
  parent.add(obj);
  return obj;
}
function finishCar(car, id) {
  const model = car.object;
  brakeHardware(car, id);
  const finish = [
    [0.63, 0.205, 0.092],
    [0.73, 0.192, 0.085],
    [0.59, 0.217, 0.104],
  ][id];
  for (const m of car.materials) {
    m.metalness = finish[0];
    m.roughness = finish[1];
    m.clearcoat = 1;

    m.clearcoatRoughness = finish[2];
    m.envMapIntensity = 1.24;
    m.onBeforeCompile = (shader) => {
      // Phản chiếu dãy đèn trên lớp sơn bằng tia phản xạ trong hệ tọa độ đường.
      shader.uniforms.paintLight = paintLight;
      shader.fragmentShader = "uniform vec4 paintLight;\n" + shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
    diffuseColor.rgb*=mix(vec3(.73,.76,.80),vec3(1.07,1.03,1.),smoothstep(.04,.9,facing));`,
      ).replace("#include <opaque_fragment>", `
        vec3 reflection = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec3 here = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
        float inside = paintLight.y;
        float strength = mix(paintLight.z,1.,inside);
        float fresnel = pow(1.-clamp(facing,0.,1.),3.);
        float height = mix(6.25,7.48,inside);
        vec2 ceiling = here.xz + reflection.xz*(height-here.y)/max(.09,reflection.y);
        float across = abs(abs(ceiling.x)-mix(6.45,4.35,inside));
        float period = mix(11.8,10.,inside);
        float phase = (ceiling.x < 0. ? 5.8 : -.1) * (1.-inside);
        float along = abs(mod(paintLight.x-ceiling.y-phase+period*.5,period)-period*.5);
        float source = 1.-smoothstep(.04,.58,across);
        source *= 1.-smoothstep(mix(.16,3.06,inside),mix(1.34,3.74,inside),along);
        source *= smoothstep(.13,.39,reflection.y);
        float horizon = exp(-abs(reflection.y-.075)*10.)*paintLight.w*(1.-inside);
        outgoingLight += vec3(1.,.45,.15)*horizon*(.048+fresnel*.18);
        outgoingLight += mix(vec3(1.,.59,.29),vec3(1.,.86,.71),inside)*
           source*strength*(.19+.34*fresnel);
        #include <opaque_fragment>
      `);
    };
  }
  car.steeringParts = [];
  car.tailLamps = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name;
    // Bolide dùng chung vật liệu hai đầu, chỉ tăng sáng phía sau khi phanh.
    if (id === 1 && name.includes("2024LightEmissiveA")) {
      car.rearBrake = { value: 0 };
      const m = o.material = o.material.clone();
      m.onBeforeCompile = shader => {
        shader.uniforms.rearBrake = car.rearBrake;
        shader.fragmentShader = "uniform float rearBrake;\n" + shader.fragmentShader.replace(
          "#include <opaque_fragment>", `
          float lampZ = cameraPosition.z - (vec4(vViewPosition,0.) * viewMatrix).z;
          outgoingLight += vec3(1.,.022,.004)*rearBrake*smoothstep(1.4,1.85,lampZ);
          #include <opaque_fragment>
        `);
      };
    }
    if (name === "Mt_Reflector_TL" || o.name === "brakes") {
      const m = o.material = o.material.clone();
      m.emissive.set(0xff1704);
      car.tailLamps.push(m);
    }
    if (
      /Interior_light|Leather|Interior_dark|Interior_Black|Carbon_Fiber|2024Carbon|2024Interior/i.test(
        name,
      )
    ) {
      const m = (o.material = o.material.clone());
      m.roughness = /carbon/i.test(name) ? 0.39 : 0.69;
      m.metalness = /carbon/i.test(name) ? 0.19 : 0.035;
      m.envMapIntensity = 0.32;
      if (id === 2) m.color.set(/light/.test(name) ? 0x343a44 : 0x171c23);
    }
    if (/rubber|tyre|tire/i.test(name)) {
      const rubber = (o.material = o.material.clone());
      rubber.roughness = 0.85;
      rubber.metalness = 0.035;
      rubber.envMapIntensity = 0.25;
    }
    if (
      /rim|alloywheels|wheel_silver|silver_metal/i.test(name) &&
      !/2024_Wheel/.test(name)
    ) {
      const alloy = (o.material = o.material.clone());
      alloy.metalness = 0.84;
      alloy.roughness = 0.27;
      alloy.envMapIntensity = 1.36;
    }
    if (/WindScreens|Glass_Gray|2024Window/.test(name)) {
      const m = (o.material = o.material.clone());
      m.roughness = 0.105;
      m.metalness = 0.15;
      m.opacity = 0.135;
      m.envMapIntensity = 0.58;
      m.depthWrite = false;
    }
    if (
      (/steering_/i.test(o.name) && !o.name.includes("column")) ||
      /^Obj_Steering/.test(o.name)
    )
      car.steeringParts.push(o);
  });
  const group = new THREE.Group();
  car.parts.splice(car.parts.length - 1, 0, group);
  car.cabin = group;
  group.visible = false;
  const pos = [
    [-0.3, 0.634, -0.573],
    [-0.4, 0.724, -0.556],
    [-0.35, 0.866, -0.642],
  ][id];
  const dial = document.createElement("canvas");
  dial.width = 512;
  dial.height = 256;
  const texture = new THREE.CanvasTexture(dial);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const w = [0.192, 0.146, 0.23][id];
  car.screen = surface(
    group,
    w,
    w / 2,
    pos,
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  car.screen.rotation.x = -0.19;
  if (id === 2) {
    const badge = document.createElement("canvas");
    badge.width = badge.height = 128;
    const ctx = badge.getContext("2d");
    ctx.fillStyle = "#ffc916";
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#171a20";
    ctx.font = "italic bold 51px Arial";
    ctx.textAlign = "center";
    ctx.fillText("V8", 64, 82);
    const logo = new THREE.CanvasTexture(badge);
    logo.colorSpace = THREE.SRGBColorSpace;
    surface(
      group,
      0.042,
      0.042,
      [-0.349, 0.823, -0.337],
      new THREE.MeshBasicMaterial({ map: logo, transparent: true }),
    ).rotation.x = -0.22;
  }
  car.dial = dial;
  car.lastSpeed = -1;
  const mpos = [
    [-0.005, 0.823, -0.486],
    [-0.09, 0.894, -0.548],
    [-0.007, 1.118, -0.281],
  ][id];
  const mw = [0.146, 0.186, 0.237][id];
  const mirror = new THREE.MeshBasicMaterial({
    map: rearTarget.texture,
    toneMapped: false,
  });
  car.mirror = surface(group, mw, mw * 0.244, mpos, mirror, -0.136);
  const trim = surface(
    group,
    mw + 0.009,
    mw * 0.244 + 0.009,
    [mpos[0], mpos[1], mpos[2] - 0.002],
    new THREE.MeshStandardMaterial({ color: 0x11161b }),
    -0.136,
  );
  const center = [
    [-0.3, 0.608, -0.395],
    [-0.4, 0.625, -0.354],
    [-0.349, 0.825, -0.365],
  ][id];
  const pivot = (car.pivot = new THREE.Group());
  pivot.position.fromArray(center);
  group.add(pivot);
  if (id !== 1) {
    model.updateMatrixWorld(true);
    pivot.updateMatrixWorld(true);
    for (const o of car.steeringParts) pivot.attach(o);
  } else {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.137, 0.016, 12, 56),
      new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.78 }),
    );
    rim.scale.y = 0.83;
    pivot.add(rim);
    box(pivot, 0x17191e, 0, 0, 0, 0.257, 0.045, 0.029);
    box(pivot, 0x282c32, 0, 0, 0.01, 0.106, 0.082, 0.038);
    for (const sign of [-1, 1])
      for (let j = 0; j < 3; j++)
        box(
          pivot,
          [0xff3928, 0x358ee5, 0xe9dc98][j],
          sign * 0.08,
          0.025 - j * 0.023,
          0.022,
          0.012,
          0.012,
          0.01,
        );
  }
  // Giữ vô lăng khi nhìn từ bên ngoài.
  pivot.removeFromParent();
  car.parts.splice(car.parts.length - 1, 0, pivot);
  if (id === 0) {
    for (const part of [group, pivot]) (deck ? player : studio).add(part);
  }
}
function drawDashboard(car) {
  const speed = Math.round(velocity * 3.6),
    ratios = [17, 26, 36, 46, 56, 67, 81];
  const gear =
    sound && !muted
      ? sound.gear + 1
      : 1 + ratios.filter((r) => velocity >= r).length;
  if (
    car.lastSpeed === speed &&
    car.lastBoost === boost &&
    car.lastNitro === Math.round(nitro)
  )
    return;
  car.lastNitro = Math.round(nitro);
  car.lastSpeed = speed;
  car.lastBoost = boost;
  const c = car.dial.getContext("2d"),
    accent = boost ? "#4ceaff" : ["#ffb329", "#29c9ff", "#ffd615"][selected];
  c.clearRect(0, 0, 512, 256);
  c.fillStyle = "#06090efe";
  c.beginPath();
  c.roundRect(2, 8, 508, 240, 34);
  c.fill();
  const rpm = Math.min(1, velocity / ratios[gear - 1]);
  for (let j = 0; j < 52; j++) {
    const a = Math.PI * (0.78 + j * 0.028);
    c.strokeStyle = j / 52 < rpm ? (j > 42 ? "#ff3820" : accent) : "#323c49";
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(256 + 95 * Math.cos(a), 139 + 95 * Math.sin(a));
    c.lineTo(256 + 115 * Math.cos(a), 139 + 115 * Math.sin(a));
    c.stroke();
  }
  c.textAlign = "center";
  c.fillStyle = "white";
  c.font = "bold 85px Arial";
  c.fillText(speed, 256, 162);
  c.font = "bold 22px Arial";
  c.fillText("KM/H", 256, 199);
  c.fillStyle = accent;
  c.font = "bold 53px Arial";
  c.fillText("D" + gear, 70, 147);
  c.font = "bold 23px Arial";
  c.fillText(boost ? "NOS" : "SPORT", 438, 112);
  c.fillStyle = "white";
  c.fillText(Math.round(nitro) + "%", 437, 157);
  car.screen.material.map.needsUpdate = true;
}
function updateCabin(active) {
  const car = cars[selected];
  if (!car.cabin) return;
  car.cabin.visible = active && viewIndex === 1;
  car.pivot.rotation.z = -steering * 0.55;
  if (!car.cabin.visible) return;
  if (!(clock - car.dialTime < 1 / 30 && clock >= car.dialTime)) {
    drawDashboard(car);
    car.dialTime = clock;
  }
  if (mode === "paused" && mirrorTime >= 0) return;
  if (clock - mirrorTime < 0.08 && clock >= mirrorTime) return;
  mirrorTime = clock;
  renderMirror();
}
function renderMirror() {
  const wasVisible = player.visible;
  mirrorCam.position.set(player.position.x, 1.32, 2.64);
  mirrorCam.lookAt(player.position.x, 1.13, 36);
  const shadow = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  player.visible = false;
  try {
    renderer.setRenderTarget(rearTarget);
    renderer.render(scene, mirrorCam);
  } finally {
    renderer.setRenderTarget(null);
    player.visible = wasVisible;
    renderer.shadowMap.autoUpdate = shadow;
  }
}
// Hộ lan kim loại, tấm phản quang và khe co giãn trên cầu.
pool(
  "steelRail",
  cube,
  new THREE.MeshStandardMaterial({ roughness: 0.46, metalness: 0.58 }),
  560,
);
pool("beacon", cube, new THREE.MeshBasicMaterial(), 200);
batch.steelRail.castShadow = true;
function roadside() {
  const start = Math.floor(dist / 5) - 15;
  for (let i = start; i < start + 49; i++) {
    const d = i * 5 - dist,
      x = center(d),
      slope = (center(d + 2.5) - center(d - 2.5)) / 5,
      yaw = -Math.atan(slope);
    const len = 5.045 * Math.hypot(1, slope);
    for (const side of [-1, 1]) {
      const edge = x + side * 7.11;
      put("steelRail", edge, 0.51, -d, 0.08, 0.35, len, 0x677381, yaw);
      for (const h of [0.376, 0.63])
        put(
          "steelRail",
          edge - side * 0.055,
          h,
          -d,
          0.082,
          0.052,
          len,
          0xa5aeb3,
          yaw,
        );
      put(
        "steelRail",
        edge - side * 0.015,
        0.37,
        -d,
        0.118,
        0.72,
        0.128,
        0x525e68,
        yaw,
      );
      put(
        "beacon",
        edge - side * 0.127,
        0.595,
        -d,
        0.07,
        0.095,
        0.175,
        side < 0 ? 0xff8036 : 0xf3ebcf,
        yaw,
      );
    }
    if (i % 8 === 0 && zone(i * 5) === 2)
      put("steelRail", x, 0.006, -d, 13, 0.012, 0.095, 0x33383e, yaw);
  }
}
// Giải hai đoạn xương cánh tay, giữ cổ tay ở hai bên vành vô lăng khi đánh lái.
const gripCache = new WeakMap();
function gripWheel(rig) {
  const car = cars[selected];
  if (!car.pivot) return;
  // Nội suy tư thế bàn tay thay vì giải lại 22 khớp mỗi khung hình.
  let poses = gripCache.get(rig);
  if (!poses) {
    poses = [];
    gripCache.set(rig, poses);
  }
  const row = (poses[selected] ??= []);
  const v = THREE.MathUtils.clamp(steering * 8 + 8, 0, 16),
    k = Math.floor(v);
  function pose(i) {
    if (row[i]) return row[i];
    const angle = (i - 8) / 8;
    for (const [joint, q] of rig.driving) joint.quaternion.copy(q);
    rig.bone("Spine2").rotateZ(angle * 0.046);
    row[i] = solveGrip(rig, car, angle);
    for (const [joint, q] of rig.driving) joint.quaternion.copy(q);
    rig.bone("Spine2").rotateZ(steering * 0.046);
    rig.bone("Head").rotateY(-steering * 0.19);
    return row[i];
  }
  const a = pose(k),
    b = pose(Math.min(k + 1, 16));
  for (let i = 0; i < a.length; i++)
    a[i][0].quaternion.slerpQuaternions(a[i][1], b[i][1], v - k);
}
function solveGrip(rig, car, steering) {
  const bone = rig.bone,
    aim = rig.aim;
  const rotations = [];
  const basis = driverSeat.getWorldQuaternion(new THREE.Quaternion());
  const scale = driverSeat.scale.x;
  for (const side of ["Left", "Right"]) {
    const sign = side === "Left" ? -1 : 1;
    const joints = ["Arm", "ForeArm", "Hand"].map((n) => bone(side + n));
    const [a, b, c] = joints.map(point),
      l = a.distanceTo(b),
      m = b.distanceTo(c);
    const center = car.pivot.position.clone();
    const target = new THREE.Vector3(
      sign * [0.147, 0.135, 0.185][selected],
      selected === 1 ? 0.041 : 0.017,
      0.002,
    )
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.48 * steering)
      .add(center);
    target
      .sub(driverSeat.position)
      .applyQuaternion(basis)
      .add(point(driverSeat));
    const handDir = new THREE.Vector3(-sign * 0.075, 0.46, -1)
      .normalize()
      .applyQuaternion(basis);
    const wrist = target.clone().addScaledVector(handDir, -0.083 * scale);
    const along = wrist.clone().sub(a),
      d = Math.min(l + m - 0.0001, along.length());
    along.normalize();
    const sideDir = new THREE.Vector3(sign * 0.34, -1, 0.03).applyQuaternion(
      basis,
    );
    sideDir.addScaledVector(along, -along.dot(sideDir)).normalize();
    const f = (l * l - m * m + d * d) / (2 * d);
    const elbow = along
      .clone()
      .multiplyScalar(f)
      .addScaledVector(sideDir, Math.sqrt(Math.max(0, l * l - f * f)));
    aim(side + "Arm", side + "ForeArm", ...elbow);
    aim(
      side + "ForeArm",
      side + "Hand",
      ...wrist.clone().sub(point(joints[1])),
    );
    aim(side + "Hand", side + "HandMiddle1", ...handDir);
    for (const finger of ["Index", "Middle", "Ring", "Pinky"]) {
      const n = side + "Hand" + finger;
      aim(
        n + "1",
        n + "2",
        ...new THREE.Vector3(-sign * 0.48, -0.09, -0.95).applyQuaternion(basis),
      );
      aim(
        n + "2",
        n + "3",
        ...new THREE.Vector3(-sign * 0.95, -0.025, 0.64).applyQuaternion(basis),
      );
      joints.push(bone(n + "1"), bone(n + "2"));
    }
    for (const o of joints) rotations.push([o, o.quaternion.clone()]);
  }
  return rotations;
}
// Cùm phanh cố định và đĩa phanh đục lỗ sau vành xe.
function brakeHardware(car, id) {
  const group = new THREE.Group();
  const centers =
    id === 0
      ? car.contacts
      : car.axles.map(({ o }) =>
          new THREE.Box3()
            .setFromObject(o, true)
            .getCenter(new THREE.Vector3()),
        );
  const radius = [0.183, 0.245, 0.237][id];
  const rotor = new THREE.MeshStandardMaterial({
    color: 0x6b6f73,
    metalness: 0.76,
    roughness: 0.43,
  });
  const ring = new THREE.RingGeometry(radius * 0.45, radius, 48);
  const caliper = new THREE.MeshStandardMaterial({
    color: [0xf68b18, 0x008cdc, 0xffbe16][id],
    metalness: 0.36,
    roughness: 0.28,
  });
  const bolts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.004, 6),
    new THREE.MeshStandardMaterial({ color: 0x191a1e }),
    centers.length * 28,
  );
  let k = 0;
  for (const p of centers) {
    const s = Math.sign(p.x),
      x = p.x + s * [0.042, 0.123, 0.072][id];
    const disc = new THREE.Mesh(ring, rotor);
    disc.position.set(x, p.y, p.z);
    disc.rotation.y = (s * Math.PI) / 2;
    group.add(disc);
    const pad = new THREE.Mesh(
      new THREE.CapsuleGeometry(radius * 0.145, radius * 0.54, 4, 9),
      caliper,
    );
    pad.position.set(x + s * 0.012, p.y + 0.01, p.z + radius * 0.78);
    group.add(pad);
    for (let j = 0; j < 28; j++) {
      const a = (j * Math.PI) / 14;
      bolts.setMatrixAt(
        k++,
        new THREE.Matrix4()
          .makeRotationZ(Math.PI / 2)
          .setPosition(
            x + s * 0.003,
            p.y + radius * 0.87 * Math.cos(a),
            p.z + radius * 0.87 * Math.sin(a),
          ),
      );
    }
  }
  group.add(bolts);
  car.parts.splice(car.parts.length - 1, 0, group);
  if (!id) (deck ? player : studio).add(group);
}
