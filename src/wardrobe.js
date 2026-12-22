// Phòng thay đồ dựng ở tỉ lệ mét, dùng chung sàn và ánh sáng cho cả hai tay đua.
let lastPortraitTime = 0,
  wardrobeZoom = 1,
  autoSpin = false;
for (const [id, yaw] of [
  ["frontFit", 0],
  ["sideFit", Math.PI / 2],
  ["backFit", Math.PI],
]) {
  by(id).onclick = () => {
    portraitYaw = yaw;
    autoSpin = false;
  };
}
by("spinFit").onclick = () => (autoSpin = !autoSpin);
canvas.addEventListener(
  "wheel",
  (e) => {
    if (!fitting) return;
    e.preventDefault();
    wardrobeZoom = THREE.MathUtils.clamp(
      wardrobeZoom + e.deltaY * 0.0008,
      0.32,
      1.12,
    );
    by("zoomFit").textContent = wardrobeZoom < .61 ? "Toàn thân" : "Cận mặt";
  },
  { passive: false },
);
const lockerRoom = new THREE.Group(),
  teamRoom = new THREE.Group();
function graphic(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function board(g, map, x, y, z, w, h) {
  const m = surface(
    g,
    w,
    h,
    [x, y, z],
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }),
    Math.PI,
  );
  return m;
}
function buildRooms() {
  portraitScene.add(lockerRoom, teamRoom);
  portraitScene.environment = studio.environment;
  portraitScene.background = new THREE.Color(0xb5c3ce);
  const floor = graphic(512, 512, (c) => {
    c.fillStyle = "#939da3";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 21000; i++) {
      c.fillStyle = i % 2 ? "#ffffff26" : "#0000001e";
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    c.strokeStyle = "#606b73";
    c.lineWidth = 4;
    c.strokeRect(0, 0, 512, 512);
  });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  floor.repeat.set(52, 52);
  pilotFloor.material.map = floor;
  pilotFloor.material.color.set(0xffffff);
  pilotFloor.material.roughness = 0.44;
  for (const [g, accent] of [
    [lockerRoom, 0xb76b36],
    [teamRoom, 0x285774],
  ]) {
    box(g, 0x9da5a7, 0, 0.32, 2.2, 16, 4, 0.1);
    box(g, 0x212c35, 0, 1.65, 1.95, 16, 0.42, 0.5);
    box(g, "#fff6d9", 0, 1.42, 1.68, 16, 0.032, 0.05);
    box(g, 0x1e2934, 0, -0.94, 1.53, 16, 0.15, 0.37);
    if (g === lockerRoom) {
      for (let i = -7; i <= 7; i++) {
        const x = i * 0.79;
        box(g, 0x252e37, x, 0.2, 1.83, 0.773, 2.35, 0.4);
        if (Math.abs(i) % 4 !== 2) {
          const grain = graphic(128, 512, (c) => {
            c.fillStyle = i % 3 === 0 ? "#926444" : "#b8855a";
            c.fillRect(0, 0, 128, 512);
            for (let j = 0; j < 380; j++) {
              c.fillStyle = j % 2 ? "#24151119" : "#ffc67d18";
              c.fillRect(
                Math.random() * 128,
                Math.random() * 500,
                0.8,
                Math.random() * 305,
              );
            }
          });
          surface(
            g,
            0.742,
            2.21,
            [x, 0.23, 1.621],
            new THREE.MeshStandardMaterial({ map: grain, roughness: 0.65 }),
            Math.PI,
          );
          box(g, 0x242c31, x - 0.262, 0.04, 1.595, 0.049, 0.245, 0.045);
          for (let j = 0; j < 4; j++)
            box(g, 0x302824, x, 1.13 - 0.037 * j, 1.593, 0.34, 0.013, 0.014);
        } else {
          for (const y of [-0.51, 0.87])
            box(g, accent, x, y, 1.57, 0.75, 0.055, 0.35);
          box(g, 0x879598, x, 0.72, 1.57, 0.74, 0.025, 0.027);
          for (let j = -1; j <= 1; j++) {
            const o = box(
              g,
              [0xe8e8e4, 0xc93324, 0x28323f][j + 1],
              x + j * 0.15,
              0.22,
              1.5,
              0.14,
              0.79,
              0.34,
            );
            o.rotation.z = j * 0.07;
            box(g, 0x989795, x + j * 0.15, 0.67, 1.52, 0.018, 0.12, 0.018);
          }
          const helmet = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 30, 20),
            new THREE.MeshPhysicalMaterial({
              color: 0xf4f4ed,
              clearcoat: 1,
              roughness: 0.24,
            }),
          );
          helmet.position.set(x, 1.05, 1.51);
          g.add(helmet);
          const visor = new THREE.Mesh(
            new THREE.SphereGeometry(
              0.164,
              30,
              14,
              Math.PI,
              Math.PI,
              1.12,
              0.67,
            ),
            new THREE.MeshStandardMaterial({
              color: 0x1c2c36,
              metalness: 0.7,
              roughness: 0.15,
            }),
          );
          visor.position.copy(helmet.position);
          g.add(visor);
        }
        const number = graphic(192, 80, (c) => {
          c.fillStyle = "#15212a";
          c.fillRect(0, 0, 192, 80);
          c.fillStyle = "#f2edda";
          c.font = "bold 51px Arial";
          c.textAlign = "center";
          c.fillText(String(8 - i).padStart(2, "0"), 96, 58);
        });
        board(g, number, x, 1.275, 1.57, 0.21, 0.088);
      }
    } else {
      board(g, avenue, 0, 0.24, 2.09, 12, 2.4);
      for (let j = -6; j <= 6; j++)
        box(g, 0x293848, j * 1.1, 0.28, 1.98, 0.06, 2.47, 0.12);
      box(g, 0x1d2d3d, 0, 0.27, 1.89, 2.7, 2.55, 0.11);
      const logo = graphic(1024, 260, (c) => {
        c.fillStyle = "#152637";
        c.fillRect(0, 0, 1024, 260);
        c.fillStyle = "#f6c43d";
        c.font = "italic 900 118px Arial";
        c.textAlign = "center";
        c.fillText("CV   /   RACING", 512, 167);
      });
      board(g, logo, 0, 0.99, 1.828, 2.58, 0.65);
      for (let i of [-1, 1])
        box(g, "#d7f3ff", i * 1.23, 0.1, 1.8, 0.036, 2.43, 0.025);
    }
    for (const i of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        box(g, accent, i * 1.88, -0.54, 0.87 + j * 0.115, 2.62, 0.065, 0.107);
      for (const x of [0.79, 2.88])
        box(g, 0x242c32, i * x, -0.775, 1.05, 0.083, 0.43, 0.41);
    }
  }
}
if (!deck) buildRooms();
function stylePilot(m) {
  if (deck) return;
  const hair = m.getObjectByName("Hair");
  if (hair) hair.visible = profile.hairdo === "natural";
  const face = m.getObjectByName("Body");
  if (hair) {
    // Hai dải tóc đuôi ngựa gắn chung với đầu trong tệp gốc.
    if (!face.userData.cropped) {
      const geo = face.geometry,
        p = geo.attributes.position,
        index = geo.index.array,
        kept = [];
      for (let j = 0; j < index.length; j += 3)
        if (
          Math.max(
            p.getZ(index[j]),
            p.getZ(index[j + 1]),
            p.getZ(index[j + 2]),
          ) > -0.146
        )
          kept.push(index[j], index[j + 1], index[j + 2]);
      face.userData.full = geo;
      face.userData.cropped = geo.clone().setIndex(kept);
    }
    face.geometry =
      profile.hairdo === "natural" ? face.userData.full : face.userData.cropped;
  }
  by("shirt").closest("label").hidden = profile.outfit === "original";

  if (!m.userData.style) {
    const accessories = new THREE.Group();
    m.add(accessories);
    m.updateWorldMatrix(true, true);
    const head = m.userData.rig.bone("Head");
    head.attach(accessories);
    m.userData.style = accessories;
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.86 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1, 38, 22, 0, Math.PI * 2, 0, 1.31),
      mat,
    );
    const bun = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), mat);
    const bill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 16),
      new THREE.MeshStandardMaterial({ color: 0x162334 }),
    );
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(1,.022,7,48),
      new THREE.MeshStandardMaterial({roughness:.78}),
    );
    trim.rotation.x = Math.PI/2;
    trim.scale.set(.109,.135,.112);
    accessories.add(crown, bun, bill, trim);
  }
  const acc = m.userData.style;
  const [crown, bun, bill, trim] = acc.children;
  const cap = profile.hairdo === "cap";
  const teamCap = cap && racingFits.includes(profile.outfit);
  crown.material.color.set(cap ? (teamCap ? profile.shirt : "#1a2b3b") : profile.hair);
  trim.visible = cap;
  trim.material.color.set(teamCap ? profile.accent : "#8c9aa9");
  crown.scale.set(
    cap ? 0.112 : 0.102,
    cap ? 0.113 : 0.104,
    cap ? 0.139 : 0.127,
  );
  crown.position.set(0, 0.839, profile.sex === "female" ? 0.012 : -0.013);
  trim.position.set(0,.870,crown.position.z);
  bun.position.set(0, 0.94, 0.087);
  bun.scale.set(0.071, 0.07, 0.076);
  bill.position.set(0, 0.867, -0.134);
  bill.scale.set(0.091, 0.008, 0.078);
  bill.rotation.x = -0.13;
  bun.visible = profile.hairdo === "bun";
  bill.visible = cap;
  acc.visible = profile.hairdo !== "natural";
  lockerRoom.visible = profile.room === "pit";
  teamRoom.visible = profile.room === "team";
  portraitScene.background =
    profile.room === "garage" ? pit : new THREE.Color(0xb4c4d3);
  pilotFloor.visible = profile.room !== "garage";
  by("pants").closest("label").hidden = ["formal", "original"].includes(
    profile.outfit,
  );
}

// Trải hoạ tiết trong hệ toạ độ của vải trước khi xương làm cong tay áo.
// Một biến thể shader cho cả ba bộ, đổi màu và bố cục qua uniform.
function preparePilotFabric(group) {
  const cloth = group.userData.cloth = {
    accent: { value: new THREE.Color(profile.accent) },
    design: { value: 0 },
  };
  group.traverse(mesh => {
    if (!mesh.isSkinnedMesh || !/^Top_(shirt|tee)$/.test(mesh.name)) return;
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    const {min,max} = geo.boundingBox;
    const cut = new THREE.Vector2(min.y, 1 / (max.y - min.y));
    mesh.material.roughness = .82;
    mesh.material.metalness = 0;
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.jerseyCut = { value: cut };
      shader.uniforms.jerseyDesign = cloth.design;
      shader.uniforms.jerseyAccent = cloth.accent;
      shader.vertexShader = "varying vec3 vGarment; uniform vec2 jerseyCut;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          vGarment = vec3(position.x, (position.y-jerseyCut.x)*jerseyCut.y, position.z);
        `);
      shader.fragmentShader = `varying vec3 vGarment;
        uniform float jerseyDesign;
        uniform vec3 jerseyAccent;
        float ribbonMask(float d,float w,float aa) {
          return 1. - smoothstep(w-aa,w+aa,abs(d));
        }
        ` + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        if (jerseyDesign > .5) {
          float x = vGarment.x;
          float y = vGarment.y;
          float aa = clamp(fwidth(y)*.55,.002,.02);
          vec3 baseFabric = diffuseColor.rgb;
          float shade = mix(.55,1.,clamp(dot(baseFabric,vec3(.31,.58,.11))*3.,0.,1.));
          vec3 threadColor = jerseyAccent * shade;
          vec3 charcoal = vec3(.014,.019,.029) + baseFabric * .075;
          float piping;
          if (jerseyDesign < 1.5) {
            float seam = abs(x)-.136+.023*cos(4.9*y);
            float flap = smoothstep(-aa,aa,seam);
            diffuseColor.rgb = mix(baseFabric, charcoal, flap*.84);
            piping = ribbonMask(seam,.007,aa*.45);
            piping += ribbonMask(y-.78,.018,aa);
            piping += ribbonMask(y-.725,.006,aa);
            if(vGarment.z > .02 && y < .88)
              diffuseColor.rgb = mix(diffuseColor.rgb,charcoal,ribbonMask(x,.005,aa*.5));
          } else if (jerseyDesign < 2.5) {
            float diagonal = y - .59 + .62*x;
            diffuseColor.rgb = mix(baseFabric,charcoal,.82 * (1. - smoothstep(-.12,-.11,diagonal)));
            piping = ribbonMask(diagonal,.057,aa) + ribbonMask(diagonal+.087,.01,aa);
          } else {
            float belt = ribbonMask(y-.645,.108,aa);
            float tile = mod(floor(x*25.)+floor((y-.645)*14.),2.);
            float visibleTiles = 1. - smoothstep(.009,.026,aa);
            diffuseColor.rgb = mix(baseFabric,mix(charcoal,vec3(.84),tile),belt*visibleTiles*.91);
            piping = ribbonMask(abs(y-.645)-.125,.009,aa);
          }
          diffuseColor.rgb = mix(diffuseColor.rgb,threadColor,min(piping,1.));
          // Đường gân mảnh ở cổ và gấu áo.
          float hem = ribbonMask(y-.034,.012,aa) + ribbonMask(y-.966,.018,aa);
          diffuseColor.rgb *= 1. - .28*min(1.,hem);
        }
        `);
    };
  });
}
by("zoomFit").onclick = () => {
  autoSpin = false;
  portraitYaw = 0;
  wardrobeZoom = wardrobeZoom < .61 ? 1 : .32;
  by("zoomFit").textContent = wardrobeZoom < .61 ? "Toàn thân" : "Cận mặt";
};
