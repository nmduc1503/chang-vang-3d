// Góc lăn bằng quãng đường chia bán kính. Cảnh ven đường được tái sử dụng theo từng đoạn.
const wheels = [];

// Đổi trục quay sang hệ tọa độ cục bộ của từng bánh để hai bên quay cùng chiều.
function rigWheels(model) {
  model.updateMatrixWorld(true);
  for (const suffix of ["FL", "FR", "RL", "RR"]) {
    const hub = model.getObjectByName("Obj_WheelHub_" + suffix);
    const rotor = model.getObjectByName("Obj_DiscRotor_" + suffix);
    const tyre = model.getObjectByName("Obj_Tyre_" + suffix);
    const radius =
      new THREE.Box3().setFromObject(tyre, true).getSize(new THREE.Vector3())
        .y / 2;
    const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(
      hub.getWorldQuaternion(new THREE.Quaternion()).invert(),
    );
    wheels.push({
      hub,
      rotor,
      radius,
      axis,
      front: suffix[0] === "F",
      base: rotor.quaternion.clone(),
      straight: hub.quaternion.clone(),
    });
  }
}
const spin = new THREE.Quaternion();
function roll(distance, turn) {
  for (const rim of trafficRims)
    rim.rotation.x = -(deck ? clock * 9 : time * 9) / 0.426;
  for (const wheel of wheels) {
    const { hub, rotor, axis, radius, front, straight, base } = wheel;
    if (front)
      hub.quaternion
        .copy(straight)
        .multiply(spin.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, turn));
    rotor.quaternion
      .copy(base)
      .premultiply(spin.setFromAxisAngle(axis, -distance / radius));
  }
}
const cloudTexture = new THREE.TextureLoader().load(
  "data:image/jpeg;base64,@@clouds.jpg@@",
);
cloudTexture.colorSpace = THREE.SRGBColorSpace;
const skyline = new THREE.Mesh(
  new THREE.SphereGeometry(270, 48, 32),
  new THREE.MeshBasicMaterial({
    map: cloudTexture,
    side: THREE.BackSide,
    fog: false,
  }),
);
skyline.scale.x = -1;
scene.add(skyline);
const facade = document.createElement("canvas");
facade.width = 256;
facade.height = 512;
const pen = facade.getContext("2d");
pen.fillStyle = "#455369";
pen.fillRect(0, 0, 256, 512);
for (let y = 0; y < 512; y += 32) {
  pen.fillStyle = "#8697ab";
  pen.fillRect(0, y, 256, 3);
  for (let x = 0; x < 256; x += 24) {
    pen.fillStyle =
      rand() < 0.18 ? "#ffce8a" : rand() < 0.55 ? "#23354c" : "#344b66";
    pen.fillRect(x + 3, y + 5, 20, 22);
    pen.fillStyle = "#ffffff33";
    pen.fillRect(x + 3, y + 5, 20, 2);
  }
}
const map = new THREE.CanvasTexture(facade);
map.colorSpace = THREE.SRGBColorSpace;
map.anisotropy = 4;
const towerMat = new THREE.MeshBasicMaterial({ map });
const batch = {};
function pool(key, geometry, material, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.frustumCulled = false;
  scene.add(mesh);
  batch[key] = mesh;
}
pool("tower", cube, towerMat, 120);
pool(
  "structure",
  cube,
  new THREE.MeshStandardMaterial({ roughness: 0.76 }),
  600,
);
pool("light", cube, new THREE.MeshBasicMaterial(), 350);
pool(
  "pine",
  new THREE.ConeGeometry(1, 1, 9),
  new THREE.MeshStandardMaterial({ flatShading: true }),
  640,
);
pool(
  "rock",
  new THREE.DodecahedronGeometry(1, 0),
  new THREE.MeshStandardMaterial({ flatShading: true }),
  180,
);
const temp = new THREE.Object3D(),
  tint = new THREE.Color();
function put(type, x, y, z, w, h, d, color, yaw = 0, lean = 0) {
  const mesh = batch[type];
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  temp.rotation.set(0, yaw, lean);
  temp.updateMatrix();
  mesh.setMatrixAt(mesh.count, temp.matrix);
  mesh.setColorAt(mesh.count++, tint.set(color));
}
const noise = (n) => Math.abs(Math.sin(n * 487.234 + 13.54) * 3847.5) % 1;

// Bốn vùng cảnh vật, mỗi vùng dài 500 m.
function zone(m) {
  return Math.floor((((m % 2000) + 2000) % 2000) / 500);
}
function travel() {
  for (const mesh of Object.values(batch)) mesh.count = 0;
  const section = zone(dist);
  skyline.position.copy(cam.position);
  skyline.rotation.y =
    0.7 + Math.atan(curve(dist + 1) - curve(dist)) + dist * 0.00038;
  for (
    let n = Math.floor(dist / 10) - 7;
    n <= Math.floor(dist / 10) + 18;
    n++
  ) {
    const at = n * 10,
      d = at - dist,
      x = center(d),
      z = -d,
      region = zone(at);
    const yaw = -Math.atan(center(d + 1) - x);
    for (const side of [-1, 1]) {
      const r = noise(n + side * 71);
      if (region === 0) {
        const h = 10 + r * 36;
        put(
          "tower",
          x + side * (21 + 5 * r),
          h / 2,
          z,
          12,
          h,
          9.6,
          r > 0.5 ? 0xffe2c3 : 0xa6bcd7,
          yaw,
        );
        put(
          "structure",
          x + side * (21 + 5 * r),
          h,
          z,
          12.2,
          0.45,
          10,
          0x343c49,
          yaw,
        );
        put(
          "tower",
          x + side * (43 + 16 * r),
          23,
          z,
          15,
          46 + 16 * r,
          15,
          0x9babc1,
        );
      } else if (region === 1) {
        put(
          "rock",
          x + side * (24 + r * 6),
          1,
          z,
          10,
          6 + 14 * r,
          10,
          0x736458,
          r,
        );
        for (let k = 0; k < 3; k++) {
          const px = x + side * (10.6 + noise(n * 5 + k) * 6),
            pz = z + k * 3.2,
            H = 5 + noise(n + k * 13) * 8;
          put("structure", px, H * 0.25, pz, 0.32, H * 0.5, 0.32, 0x513027);
          for (let j = 0; j < 3; j++)
            put(
              "pine",
              px,
              H * (0.42 + j * 0.2),
              pz,
              H * (0.22 - 0.04 * j),
              H * 0.49,
              H * (0.22 - 0.04 * j),
              [0x12372f, 0x205044, 0x306251][j],
              r,
            );
        }
      } else if (region === 2) {
        put("structure", x + side * 8.1, 1, z, 0.27, 2, 0.28, 0x24303d);
        if (n % 5 === 0) {
          put("structure", x + side * 9, 9, z, 1.25, 20, 1.4, 0xb23b26);
          put("structure", x + side * 4.5, 17, z, 9.15, 1.1, 1.3, 0xc94831);
          put("light", x + side * 9, 19.2, z, 0.5, 0.5, 0.5, 0xff5540);
        }
        const span = ((n % 5) + 5) % 5;
        put(
          "structure",
          x + side * 8.4,
          1 + Math.abs(2.5 - span) * 3,
          z,
          0.1,
          2 + Math.abs(2.5 - span) * 6,
          0.1,
          0xbf4e39,
        );
        put("rock", x + side * 70, -9, z, 28, 15 + r * 20, 23, 0x52445a);
      } else {
        put("structure", x + side * 10, 4, z, 2, 10, 11.3, 0x252539, yaw);
        put("structure", x + side * 5, 8.5, z, 11, 1, 11.2, 0x1d2030, yaw);
        put("light", x + side * 8.6, 2.35, z, 0.17, 0.22, 10.5, 0x27daff, yaw);
        put("light", x + side * 4.8, 7.91, z, 0.4, 0.09, 7, 0xffefbb, yaw);
        put("light", x + side * 8.7, 4.5, z, 0.28, 7, 0.25, 0xff7029);
        put("light", x + side * 4.4, 7.8, z, 8.95, 0.2, 0.22, 0xff7029);
      }
    }
  }
  for (const mesh of Object.values(batch)) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  for (const p of palms) p.g.visible = zone(dist - p.g.position.z) < 2;
  const tunnel =
    section === 3
      ? Math.min(1, (dist % 500) / 25, (500 - (dist % 500)) / 25)
      : 0;
  light.intensity = 2.8 - 2.5 * tunnel;
  scene.fog.color.set(0xf4c5aa).lerp(tint.set(0x353454), tunnel);
  scene.fog.far = 170 - 65 * tunnel;
  mats.get("#47444b").color.set(section === 2 ? 0x426681 : 0x47444b);
  const bend = Math.atan(center(9) / 9);
  roll(
    dist,
    mode === "race" || mode === "paused"
      ? -steering * 0.15 - bend
      : -bend - (page === 4 ? 0.11 * Math.cos(clock * 2) : 0),
  );
}
