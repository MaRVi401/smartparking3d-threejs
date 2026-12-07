import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { SLOT_COLORS, LANES } from "./config.js";

/* ---------- Helper label HTML (CSS2D) ---------- */
function label(text, cls) {
  const el = document.createElement("div");
  el.className = `label2d ${cls}`;
  el.textContent = text;
  return new CSS2DObject(el);
}

/* ---------- Geometri & material bersama (hemat memori) ---------- */
const geo = {
  carBody: new THREE.BoxGeometry(2.05, 0.72, 4.1),
  carCabin: new THREE.BoxGeometry(1.72, 0.62, 2.15),
  lamp: new THREE.BoxGeometry(0.32, 0.16, 0.08),
  carWheel: new THREE.CylinderGeometry(0.38, 0.38, 0.28, 20).rotateZ(
    Math.PI / 2,
  ),
  motoFrame: new THREE.BoxGeometry(0.42, 0.5, 1.55),
  motoSeat: new THREE.BoxGeometry(0.38, 0.16, 0.8),
  motoBar: new THREE.BoxGeometry(0.82, 0.07, 0.07),
  motoLamp: new THREE.BoxGeometry(0.22, 0.14, 0.06),
  motoWheel: new THREE.CylinderGeometry(0.3, 0.3, 0.15, 18).rotateZ(
    Math.PI / 2,
  ),
};

export const lightMats = {
  head: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.7,
  }),
  tail: new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.6,
  }),
};
const mats = {
  glass: new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.1,
    metalness: 0.6,
  }),
  tire: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }),
  seat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
  chrome: new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.8,
    roughness: 0.25,
  }),
};
const bodyCache = new Map();
function bodyMat(color, roughness, metalness) {
  const k = `${color}|${roughness}`;
  if (!bodyCache.has(k))
    bodyCache.set(
      k,
      new THREE.MeshStandardMaterial({ color, roughness, metalness }),
    );
  return bodyCache.get(k);
}
const shadowed = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/* ---------- Kendaraan ---------- */
function buildCar(color) {
  const g = new THREE.Group();
  const body = shadowed(
    new THREE.Mesh(geo.carBody, bodyMat(color, 0.28, 0.45)),
  );
  body.position.y = 0.64;
  g.add(body);

  const cabin = shadowed(new THREE.Mesh(geo.carCabin, mats.glass));
  cabin.position.set(0, 1.26, -0.2);
  g.add(cabin);

  [-0.72, 0.72].forEach((x) => {
    const h = new THREE.Mesh(geo.lamp, lightMats.head);
    h.position.set(x, 0.68, 2.07);
    g.add(h);
    const t = new THREE.Mesh(geo.lamp, lightMats.tail);
    t.position.set(x, 0.68, -2.07);
    g.add(t);
  });

  const wheels = [];
  [
    [-1.02, 1.28],
    [1.02, 1.28],
    [-1.02, -1.28],
    [1.02, -1.28],
  ].forEach(([x, z]) => {
    const w = new THREE.Mesh(geo.carWheel, mats.tire);
    w.position.set(x, 0.38, z);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  g.userData.wheelR = 0.38;
  return g;
}

function buildMoto(color) {
  const g = new THREE.Group();
  const frame = shadowed(
    new THREE.Mesh(geo.motoFrame, bodyMat(color, 0.32, 0.35)),
  );
  frame.position.y = 0.62;
  g.add(frame);

  const seat = new THREE.Mesh(geo.motoSeat, mats.seat);
  seat.position.set(0, 0.92, -0.2);
  g.add(seat);

  const bar = new THREE.Mesh(geo.motoBar, mats.chrome);
  bar.position.set(0, 1.1, 0.52);
  g.add(bar);

  const head = new THREE.Mesh(geo.motoLamp, lightMats.head);
  head.position.set(0, 0.95, 0.8);
  g.add(head);
  const tail = new THREE.Mesh(geo.motoLamp, lightMats.tail);
  tail.position.set(0, 0.85, -0.8);
  g.add(tail);

  const wheels = [];
  [0.62, -0.62].forEach((z) => {
    const w = new THREE.Mesh(geo.motoWheel, mats.tire);
    w.position.set(0, 0.3, z);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  });
  g.userData.wheels = wheels;
  g.userData.wheelR = 0.3;
  return g;
}

export function createVehicle(type, { color, plate, id }) {
  const g = type === "car" ? buildCar(color) : buildMoto(color);
  g.name = `${type === "car" ? "Mobil" : "Motor"} ${plate}`;
  g.userData.vehicleId = id;
  g.userData.type = type;
  const tag = label(plate, "plate-tag");
  tag.position.set(0, type === "car" ? 2.35 : 1.9, 0);
  g.add(tag);
  g.userData.tag = tag;
  return g;
}

/* ---------- Pohon & Gerbang ---------- */
function createTree(x, z) {
  const tree = new THREE.Group();
  tree.name = "Pohon Penyejuk Area";
  tree.position.set(x, 0, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.32, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }),
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tree.add(trunk);

  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.75,
  });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 14), crownMat);
  c1.position.y = 3.0;
  c1.castShadow = true;
  tree.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.0, 14), crownMat);
  c2.position.y = 4.1;
  c2.castShadow = true;
  tree.add(c2);
  return tree;
}

/* ---------- Bangunan supermarket ---------- */
function createSupermarket() {
  const shop = new THREE.Group();
  shop.name = "Supermarket";
  // Ditempatkan tepat di tengah, di belakang deretan parkir mobil dan motor.
  // Fasad diputar agar pintu dan jendela menghadap ke area parkir (+Z).
  shop.position.set(0, 0, -25);
  shop.rotation.y = Math.PI;

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.82,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
  });
  const signMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x713f12,
    emissiveIntensity: 0.18,
  });

  // Bangunan utama: lebar 16, tinggi 6, kedalaman 14.
  const body = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 14), wallMat);
  body.position.set(0, 3, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  shop.add(body);

  // Lis fasad dan kanopi depan (menghadap area parkir / arah -Z).
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(16.3, 0.75, 0.35),
    accentMat,
  );
  fascia.position.set(0, 5.65, -7.12);
  fascia.castShadow = true;
  shop.add(fascia);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(12.5, 0.22, 1.8),
    accentMat,
  );
  awning.position.set(0, 3.55, -7.55);
  awning.castShadow = true;
  shop.add(awning);

  // Jendela kaca depan kiri dan kanan; pintu berada di tengah.
  [-4.65, 4.65].forEach((x) => {
    const window = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.45, 0.12),
      glassMat,
    );
    window.position.set(x, 2.05, -7.08);
    shop.add(window);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(4.35, 2.58, 0.16),
      darkMat,
    );
    frame.position.set(x, 2.05, -7.17);
    // Frame diletakkan di belakang kaca agar tepi jendela terlihat.
    shop.add(frame);
    window.position.z = -7.27;
  });

  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 2.65, 0.2),
    darkMat,
  );
  doorFrame.position.set(0, 1.55, -7.2);
  shop.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.45, 0.1), glassMat);
  door.position.set(0, 1.55, -7.32);
  shop.add(door);
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.65, 0.08),
    signMat,
  );
  handle.position.set(0.72, 1.5, -7.42);
  shop.add(handle);

  // Papan nama gedung POLINDRA.
  const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 0.28), darkMat);
  sign.position.set(0, 4.75, -7.24);
  shop.add(sign);

  // Panel putih untuk logo POLINDRA.
  const signFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.75,
  });

  const signFace = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.92, 0.08),
    signFaceMat,
  );
  signFace.position.set(0, 4.75, -7.42);
  shop.add(signFace);

  // Menyimpan material menyala & lampu pylon logo untuk kontrol siang/malam
  const logoGlowMaterials = [];
  let logoSignLight = null;

  // Logo POLINDRA 3D dengan efek lampu Pylon Sign
  function createPolindraLogo3D() {
    const logoGroup = new THREE.Group();

    const OUTER_R = 1.0;
    const INNER_R = 0.74;
    const DEPTH = 0.06;

    // 0. Housing / Bingkai Kotak Lampu Pylon Sign di belakang logo
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.6,
    });
    const housingMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.045, 1.045, 0.04, 64),
      housingMat,
    );
    housingMesh.rotation.x = Math.PI / 2;
    housingMesh.position.z = -0.02;
    logoGroup.add(housingMesh);

    // 1. Pita bawah emas (busur dari -10° sampai -170°)
    const bandStart = -Math.PI * 0.056;
    const bandEnd = -Math.PI * 0.944;
    const bandShape = new THREE.Shape();
    bandShape.absarc(0, 0, OUTER_R, bandStart, bandEnd, true);
    bandShape.absarc(0, 0, INNER_R, bandEnd, bandStart, false);
    bandShape.closePath();

    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xd2c42c,
      emissive: new THREE.Color(0xeab308),
      emissiveIntensity: 0,
      roughness: 0.4,
      metalness: 0.15,
    });
    logoGlowMaterials.push({ mat: bandMat, nightIntensity: 0.85 });

    logoGroup.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(bandShape, {
          depth: DEPTH,
          bevelEnabled: false,
        }),
        bandMat,
      ),
    );

    // 2. Roda gigi biru tua (200° bagian atas, 10 gigi persegi lebar)
    const gearShape = new THREE.Shape();
    const baseR = 0.89;
    const tipR = 1.0;
    const teethCount = 10;
    const gStart = Math.PI * 1.056;
    const gEnd = -Math.PI * 0.056;
    const step = (gStart - gEnd) / teethCount;

    gearShape.moveTo(Math.cos(gStart) * baseR, Math.sin(gStart) * baseR);
    for (let i = 0; i < teethCount; i++) {
      const a0 = gStart - i * step;
      const a1 = a0 - step * 0.25;
      const a2 = a0 - step * 0.75;
      const a3 = a0 - step;
      gearShape.lineTo(Math.cos(a1) * baseR, Math.sin(a1) * baseR);
      gearShape.lineTo(Math.cos(a1) * tipR, Math.sin(a1) * tipR);
      gearShape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
      gearShape.lineTo(Math.cos(a2) * baseR, Math.sin(a2) * baseR);
      gearShape.lineTo(Math.cos(a3) * baseR, Math.sin(a3) * baseR);
    }
    gearShape.lineTo(Math.cos(gEnd) * INNER_R, Math.sin(gEnd) * INNER_R);
    gearShape.absarc(0, 0, INNER_R, gEnd, gStart, false);
    gearShape.closePath();

    const gearMat = new THREE.MeshStandardMaterial({
      color: 0x00007a,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0,
      roughness: 0.35,
      metalness: 0.2,
    });
    logoGlowMaterials.push({ mat: gearMat, nightIntensity: 0.8 });

    logoGroup.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(gearShape, {
          depth: DEPTH,
          bevelEnabled: true,
          bevelSize: 0.006,
          bevelThickness: 0.006,
          bevelSegments: 1,
        }),
        gearMat,
      ),
    );

    // 3. Cakram kuning terang (cincin kuning penuh)
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfff200,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0,
      roughness: 0.35,
    });
    logoGlowMaterials.push({ mat: yellowMat, nightIntensity: 1.15 });

    const yellowDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 0.04, 64),
      yellowMat,
    );
    yellowDisc.rotation.x = Math.PI / 2;
    yellowDisc.position.z = 0.06;
    logoGroup.add(yellowDisc);

    // 4. Segi delapan biru muda (sisi datar di atas)
    const octShape = new THREE.Shape();
    const octR = 0.72;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      const x = Math.cos(a) * octR;
      const y = Math.sin(a) * octR;
      if (i === 0) octShape.moveTo(x, y);
      else octShape.lineTo(x, y);
    }
    octShape.closePath();

    const octMat = new THREE.MeshStandardMaterial({
      color: 0x86a8d4,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    logoGlowMaterials.push({ mat: octMat, nightIntensity: 0.8 });

    const octMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(octShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSize: 0.01,
        bevelThickness: 0.01,
        bevelSegments: 1,
      }),
      octMat,
    );
    octMesh.position.z = 0.07;
    logoGroup.add(octMesh);

    // 5. Bola biru dengan gradasi (putih di tengah, biru tua di tepi)
    const sphereR = 0.54;
    const sphereGeo = new THREE.SphereGeometry(sphereR, 64, 48);
    const pos = sphereGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const stops = [
      [0.0, new THREE.Color("#ffffff")],
      [0.3, new THREE.Color("#c6dbee")],
      [0.62, new THREE.Color("#6a9ac8")],
      [1.0, new THREE.Color("#2d68a4")],
    ];
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / sphereR;
      const v = pos.getY(i) / sphereR;
      const d = Math.min(1, Math.hypot(u + 0.12, v - 0.12) / 1.2);
      for (let k = 0; k < stops.length - 1; k++) {
        if (d <= stops[k + 1][0]) {
          const t = (d - stops[k][0]) / (stops[k + 1][0] - stops[k][0]);
          tmp.lerpColors(stops[k][1], stops[k + 1][1], t);
          break;
        }
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    sphereGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const sphereMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    logoGlowMaterials.push({ mat: sphereMat, nightIntensity: 0.75 });

    const centerSphere = new THREE.Mesh(sphereGeo, sphereMat);
    centerSphere.scale.set(1, 1, 0.9);
    centerSphere.position.set(0, -0.01, 0.12);
    logoGroup.add(centerSphere);

    // 6. Tiga pita orbit oranye (cincin miring)
    const orbitMat = new THREE.MeshStandardMaterial({
      color: 0xff6a13,
      emissive: new THREE.Color(0xff5500),
      emissiveIntensity: 0.15,
      roughness: 0.25,
      metalness: 0.1,
    });
    logoGlowMaterials.push({
      mat: orbitMat,
      dayIntensity: 0.15,
      nightIntensity: 1.4,
    });

    const orbitSphereR = 0.585;
    [0.13, 0, -0.13].forEach((c) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, -0.01, 0.12);
      pivot.rotation.z = 0.5;

      const tilt = new THREE.Group();
      tilt.rotation.x = -1.0;
      pivot.add(tilt);

      const r = Math.sqrt(orbitSphereR * orbitSphereR - c * c);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.028, 12, 80, Math.PI + 0.7),
        orbitMat,
      );
      ring.rotation.z = Math.PI - 0.35;
      ring.position.z = c;
      tilt.add(ring);

      logoGroup.add(pivot);
    });

    // 7. Teks melengkung "POLITEKNIK NEGERI INDRAMAYU" di pita emas
    const S = 2048;
    const textCanvas = document.createElement("canvas");
    textCanvas.width = S;
    textCanvas.height = S;
    const ctx = textCanvas.getContext("2d");
    ctx.clearRect(0, 0, S, S);

    const text = "POLITEKNIK NEGERI INDRAMAYU";
    const cx = S / 2;
    const cy = S / 2;
    const textRadius = 0.88 * (S / 2);
    ctx.font = "italic bold 165px Arial, sans-serif";
    ctx.fillStyle = "#0a0a40";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const chars = [...text];
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const rawTotal = widths.reduce((a, b) => a + b, 0);
    const targetLen = Math.PI * 0.76 * textRadius;
    const squeeze = Math.max(0.55, Math.min(1, targetLen / rawTotal));
    const totalAngle = (rawTotal * squeeze) / textRadius;

    let cum = 0;
    chars.forEach((ch, i) => {
      const w = widths[i] * squeeze;
      const angle = Math.PI / 2 + totalAngle / 2 - (cum + w / 2) / textRadius;
      cum += w;
      ctx.save();
      ctx.translate(
        cx + Math.cos(angle) * textRadius,
        cy + Math.sin(angle) * textRadius,
      );
      ctx.rotate(angle - Math.PI / 2);
      ctx.scale(squeeze, 1);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });

    const textTex = new THREE.CanvasTexture(textCanvas);
    textTex.colorSpace = THREE.SRGBColorSpace;
    textTex.anisotropy = 8;
    const textPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 2.0),
      new THREE.MeshBasicMaterial({
        map: textTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    textPlane.position.z = DEPTH + 0.006;
    logoGroup.add(textPlane);

    // 8. PointLight di depan logo untuk memancarkan cahaya pylon sign ke dinding bangunan
    logoSignLight = new THREE.PointLight(0xfff4d2, 0, 7.5, 1.6);
    logoSignLight.position.set(0, 0, 0.75);
    logoGroup.add(logoSignLight);

    return logoGroup;
  }

  function setLogoNight(isNight) {
    logoGlowMaterials.forEach(({ mat, dayIntensity = 0, nightIntensity }) => {
      mat.emissiveIntensity = isNight ? nightIntensity : dayIntensity;
    });
    if (logoSignLight) {
      logoSignLight.intensity = isNight ? 3.2 : 0;
    }
  }

  const logo3D = createPolindraLogo3D();
  logo3D.rotation.y = Math.PI;
  logo3D.position.set(0, 4.75, -7.49);
  shop.add(logo3D);

  // Atap datar dan unit ventilasi sederhana.
  const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.35, 14.6), darkMat);
  roof.position.y = 6.15;
  roof.castShadow = true;
  shop.add(roof);
  const vent = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 1.8), accentMat);
  vent.position.set(5.2, 6.55, 3.5);
  shop.add(vent);

  // Trotoar kecil di depan pintu masuk.
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 0.18, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }),
  );
  sidewalk.position.set(0, 0.08, -8.5);
  sidewalk.receiveShadow = true;
  shop.add(sidewalk);

  return { group: shop, setLogoNight };
}

/* ---------- Marka arah lalu lintas ---------- */
function createTrafficArrow(x, z, direction = "in") {
  // Bentuk panah dibuat pada bidang XY lalu diputar agar berada di permukaan XZ.
  const shape = new THREE.Shape();
  if (direction === "in") {
    // Ujung panah mengarah ke -Z (masuk ke area parkir).
    shape.moveTo(0, 1.05);
    shape.lineTo(0.48, 0.35);
    shape.lineTo(0.17, 0.35);
    shape.lineTo(0.17, -0.85);
    shape.lineTo(-0.17, -0.85);
    shape.lineTo(-0.17, 0.35);
    shape.lineTo(-0.48, 0.35);
  } else {
    // Ujung panah mengarah ke +Z (keluar menuju jalan raya).
    shape.moveTo(0, -1.05);
    shape.lineTo(0.48, -0.35);
    shape.lineTo(0.17, -0.35);
    shape.lineTo(0.17, 0.85);
    shape.lineTo(-0.17, 0.85);
    shape.lineTo(-0.17, -0.35);
    shape.lineTo(-0.48, -0.35);
  }
  shape.closePath();
  const arrow = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({
      color: direction === "in" ? 0x22c55e : 0x38bdf8,
      side: THREE.DoubleSide,
    }),
  );
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.set(x, 0.025, z);
  arrow.name = direction === "in" ? "Panah Jalur Masuk" : "Panah Jalur Keluar";
  return arrow;
}

function createGateUnit({
  name,
  tagText,
  position,
  boothColor,
  barrierLength,
}) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(...position);

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.5, 2.1),
    new THREE.MeshStandardMaterial({ color: boothColor, roughness: 0.4 }),
  );
  booth.position.y = 1.25;
  booth.castShadow = true;
  group.add(booth);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.25, 2.5),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  );
  roof.position.y = 2.62;
  roof.castShadow = true;
  group.add(roof);

  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.1, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
  );
  post.position.set(1.55, 0.55, 0);
  post.castShadow = true;
  group.add(post);

  // Lampu sinyal gerbang (merah = tertutup, hijau = terbuka)
  const signal = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  signal.position.set(1.55, 1.25, 0.38);
  group.add(signal);

  const barrierPivot = new THREE.Group();
  barrierPivot.position.set(1.55, 0.98, 0);
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(barrierLength, 0.11, 0.11),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }),
  );
  arm.position.x = barrierLength / 2;
  arm.castShadow = true;
  barrierPivot.add(arm);
  group.add(barrierPivot);

  const tag = label(tagText, "gate-tag");
  tag.position.set(0, 3.5, 0);
  group.add(tag);

  return { group, barrierPivot, signal };
}

/* ---------- Dunia parkir ---------- */
export function createParkingObjects(scene) {
  // Rumput + jalan raya
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 1 }),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.15;
  grass.receiveShadow = true;
  grass.name = "Area Hijau";
  scene.add(grass);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(80, 0.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 }),
  );
  road.position.set(0, -0.1, 21);
  road.receiveShadow = true;
  road.name = "Jalan Raya";
  scene.add(road);

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  for (let x = -36; x <= 36; x += 4.5) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.02, 0.16),
      dashMat,
    );
    dash.position.set(x, 0.011, 20);
    scene.add(dash);
  }

  // Supermarket berada di tengah, di belakang area parkir mobil dan motor.
  const supermarket = createSupermarket();
  scene.add(supermarket.group);

  // Lahan parkir, marka
  const lotGroup = new THREE.Group();
  lotGroup.name = "Area & Marka Parkir";

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.4, 28),
    new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.88 }),
  );
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  lotGroup.add(ground);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.5, 30),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 }),
  );
  curb.position.y = -0.35;
  curb.receiveShadow = true;
  lotGroup.add(curb);

  const carLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i <= 4; i++) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, 5.2),
      carLineMat,
    );
    line.position.set(-15.5 + i * 3.0, 0.01, -8.5);
    lotGroup.add(line);
  }
  const motoLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i <= 6; i++) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.02, 2.8),
      motoLineMat,
    );
    line.position.set(4.5 + i * 1.8, 0.01, -9);
    lotGroup.add(line);
  }
  const divider = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 18),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 }),
  );
  divider.position.set(1.2, 0.07, 1.5);
  divider.receiveShadow = true;
  divider.castShadow = true;
  divider.name = "Pembatas Jalur Mobil & Motor";
  lotGroup.add(divider);
  scene.add(lotGroup);

  // Gerbang
  const carGate = createGateUnit({
    name: "Gerbang Jalur Mobil",
    tagText: "GERBANG MOBIL",
    position: [-11.5, 0, 9.5],
    boothColor: 0x1d4ed8,
    barrierLength: 4.0,
  });
  const motoGate = createGateUnit({
    name: "Gerbang Jalur Motor",
    tagText: "GERBANG MOTOR",
    position: [7.2, 0, 9.5],
    boothColor: 0x0f766e,
    barrierLength: 2.8,
  });
  scene.add(carGate.group, motoGate.group);

  // Penanda jalur masuk / keluar
  const laneTag = (txt, cls, x, z) => {
    const t = label(txt, `lane-tag ${cls}`);
    t.position.set(x, 0.15, z);
    scene.add(t);
  };
  // Label dan panah ditempatkan dekat mulut gerbang. Marka putih
  // melintang yang sebelumnya berada di bawah roda kendaraan dihapus.
  laneTag("IN ▼", "in", LANES.car.inX, 12.0);
  laneTag("OUT ▲", "out", LANES.car.outX, 9.8);
  laneTag("IN ▼", "in", LANES.moto.inX, 12.0);
  laneTag("OUT ▲", "out", LANES.moto.outX, 10.8);

  scene.add(
    createTrafficArrow(LANES.car.inX, 12.0, "in"),
    createTrafficArrow(LANES.car.outX, 10.0, "out"),
    createTrafficArrow(LANES.moto.inX, 12.0, "in"),
    createTrafficArrow(LANES.moto.outX, 10.8, "out"),
  );

  // Kanopi motor
  const canopy = new THREE.Group();
  canopy.name = "Kanopi Parkir Motor";
  canopy.position.set(9.9, 0, -9);
  const pillarGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.1, 16);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.65,
  });
  [
    [-5.4, -1.5],
    [5.4, -1.5],
    [-5.4, 1.5],
    [5.4, 1.5],
  ].forEach(([x, z]) => {
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(x, 1.55, z);
    p.castShadow = true;
    canopy.add(p);
  });
  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.18, 4.2),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.3,
      metalness: 0.35,
    }),
  );
  canopyRoof.position.y = 3.15;
  canopyRoof.rotation.x = 0.07;
  canopyRoof.castShadow = true;
  canopy.add(canopyRoof);
  scene.add(canopy);

  /* ---------- SLOT ---------- */
  const slots = [];
  const slotById = new Map();

  function addSlot(type, id, x, z, w, d, ringIn, ringOut) {
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        color: SLOT_COLORS.free,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(x, 0.025, z);
    fill.userData.slotId = id;
    scene.add(fill);

    const marker = new THREE.Mesh(
      new THREE.RingGeometry(ringIn, ringOut, 32),
      new THREE.MeshBasicMaterial({
        color: SLOT_COLORS.free,
        side: THREE.DoubleSide,
      }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.04, z);
    marker.userData.slotId = id;
    scene.add(marker);

    const tag = label(id, "slot-tag free");
    tag.position.set(x, 0.1, z + d / 2 - 0.35);
    scene.add(tag);

    const slot = {
      id,
      type,
      x,
      z,
      w,
      d,
      state: "free",
      vehicleId: null,
      fill,
      marker,
      tagEl: tag.element,
    };
    slots.push(slot);
    slotById.set(id, slot);
  }

  [-14.0, -11.0, -8.0, -5.0].forEach((x, i) =>
    addSlot("car", `A${i + 1}`, x, -8.5, 2.8, 5.0, 0.55, 0.82),
  );
  [5.4, 7.2, 9.0, 10.8, 12.6, 14.4].forEach((x, i) =>
    addSlot("moto", `M${i + 1}`, x, -9, 1.6, 2.7, 0.35, 0.55),
  );

  function setSlotState(slot, st) {
    slot.state = st;
    const c = SLOT_COLORS[st];
    slot.marker.material.color.setHex(c);
    slot.fill.material.color.setHex(c);
    slot.tagEl.className = `label2d slot-tag ${st}`;
  }

  /* ---------- Lampu jalan & pohon ---------- */
  const lampLights = [];
  const lampBulbs = [];
  function addStreetLamp(x, z, name) {
    const lamp = new THREE.Group();
    lamp.name = name;
    lamp.position.set(x, 0, z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 5.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 }),
    );
    pole.position.y = 2.7;
    pole.castShadow = true;
    lamp.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.35,
      }),
    );
    bulb.position.y = 5.5;
    lamp.add(bulb);

    // Cahaya lampu jalan lebih terang dan menjangkau area lebih luas.
    const light = new THREE.PointLight(
      0xfde047, // Warna kuning hangat
      0, // Intensitas awal, dikendalikan environment.js
      32, // Jangkauan cahaya
      1.5, // Penurunan intensitas cahaya
    );
    light.position.set(0, 5.2, 0);
    lamp.add(light);

    scene.add(lamp);
    lampLights.push(light);
    lampBulbs.push(bulb);
  }
  // Lampu ditempatkan di tepi area agar tidak menghalangi slot dan jalur kendaraan.
  addStreetLamp(-19.5, -1.5, "Lampu Penerangan Sisi Barat");
  addStreetLamp(19.5, -1.5, "Lampu Penerangan Sisi Timur");
  addStreetLamp(-19.5, 11.5, "Lampu Penerangan Gerbang Barat");
  addStreetLamp(19.5, 11.5, "Lampu Penerangan Gerbang Timur");

  // Pohon dipindahkan ke area luar tepi parkir dan dijauhkan dari supermarket.
  [
    [-23.5, -10],
    [-23.5, 8],
    [22.5, 10],
    [24, -3],
  ].forEach(([x, z]) => {
    scene.add(createTree(x, z));
  });

  /* ---------- Cincin seleksi ---------- */
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.72, 48),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.visible = false;
  selectionRing.raycast = () => {};
  scene.add(selectionRing);

  return {
    gates: { car: carGate, moto: motoGate },
    slots,
    slotById,
    setSlotState,
    createVehicle,
    lampLights,
    lampBulbs,
    lightMats,
    selectionRing,
    setLogoNight: supermarket.setLogoNight,
  };
}
