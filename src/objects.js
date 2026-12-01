import * as THREE from 'three';
import { createProceduralAsphaltTexture } from './scene.js';

export function buildParkingEnvironment(scene) {
  const streetLights = [];
  const slots = [];

  // 1. Lahan Utama & Aspal
  const asphaltTex = createProceduralAsphaltTexture();
  const groundGeo = new THREE.BoxGeometry(56, 0.4, 44);
  const groundMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.82,
    metalness: 0.1
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Rumput Perimeter Luar
  const grassGeo = new THREE.PlaneGeometry(180, 180);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x2d4c3e, roughness: 0.95 });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.41;
  grass.receiveShadow = true;
  scene.add(grass);

  // Trotoar Pembatas Perimeter
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
  const curbBorders = [
    { w: 56.6, d: 0.6, x: 0, z: -22.2 },
    { w: 56.6, d: 0.6, x: 0, z: 22.2 },
    { w: 0.6, d: 44, x: -28.2, z: 0 },
    { w: 0.6, d: 44, x: 28.2, z: 0 }
  ];
  curbBorders.forEach(b => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.35, b.d), curbMat);
    mesh.position.set(b.x, 0.175, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  // Pulau Tengah
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
  const centerIsland = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 2.2), islandMat);
  centerIsland.position.set(0, 0.14, 0);
  centerIsland.castShadow = true;
  centerIsland.receiveShadow = true;
  scene.add(centerIsland);

  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  for (let x = -10; x <= 10; x += 2.5) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.3), stripeMat);
    stripe.position.set(x, 0.29, 0);
    scene.add(stripe);
  }

  // 2. Pos Jaga & Sistem Gerbang
  const boothGroup = new THREE.Group();
  boothGroup.position.set(0, 0, 16.5);

  const boothBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.1, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.3 })
  );
  boothBase.position.y = 0.55;
  boothBase.castShadow = true;
  boothGroup.add(boothBase);

  const boothGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 1.3, 2.4),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
      metalness: 0.1
    })
  );
  boothGlass.position.y = 1.75;
  boothGroup.add(boothGlass);

  const boothRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.28, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 })
  );
  boothRoof.position.y = 2.54;
  boothRoof.castShadow = true;
  boothGroup.add(boothRoof);
  scene.add(boothGroup);

  function createBoomGate(x, z, armDirection = 1) {
    const gateGroup = new THREE.Group();
    gateGroup.position.set(x, 0, z);

    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.25, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
    );
    housing.position.y = 0.625;
    housing.castShadow = true;
    gateGroup.add(housing);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.05, 0);

    const armLength = 4.6;
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, armLength, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    arm.rotation.z = (Math.PI / 2) * armDirection;
    arm.position.x = (armLength / 2) * armDirection;
    arm.castShadow = true;
    pivot.add(arm);

    for (let i = 0.6; i < armLength; i += 1.0) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.064, 0.4, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.3 })
      );
      band.rotation.z = (Math.PI / 2) * armDirection;
      band.position.x = i * armDirection;
      pivot.add(band);
    }

    gateGroup.add(pivot);
    scene.add(gateGroup);
    return { group: gateGroup, pivot, targetAngle: 0, currentAngle: 0, armDirection };
  }

  const entryGate = createBoomGate(-2.2, 16.5, -1);
  const exitGate = createBoomGate(2.2, 16.5, 1);

  // 3. Zona Slot Parkir Mobil (Baris Utara: 8 Slot)
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const carSlotCount = 8;
  const carStartX = -17.5;
  const carSpacing = 5.0;

  for (let i = 0; i < carSlotCount; i++) {
    const x = carStartX + i * carSpacing;
    const z = -14.5;
    const id = `C-0${i + 1}`;

    const leftLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 6.2), lineMat);
    leftLine.position.set(x - 1.9, 0.01, z);
    scene.add(leftLine);

    const rightLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 6.2), lineMat);
    rightLine.position.set(x + 1.9, 0.01, z);
    scene.add(rightLine);

    const stopper = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.16, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })
    );
    stopper.position.set(x, 0.08, z - 2.3);
    stopper.castShadow = true;
    scene.add(stopper);

    const sensorPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.4, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
    );
    sensorPole.position.set(x, 1.2, z - 3.3);
    sensorPole.castShadow = true;
    scene.add(sensorPole);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.1
    });
    const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), ledMat);
    ledMesh.position.set(x, 2.45, z - 3.3);
    scene.add(ledMesh);

    const hitPlane = new THREE.Mesh(
      new THREE.BoxGeometry(3.7, 0.2, 6.0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 })
    );
    hitPlane.position.set(x, 0.1, z);
    scene.add(hitPlane);

    const slotObj = {
      id,
      type: 'car',
      zoneName: 'Zona Mobil Umum',
      ratePerHour: 5000,
      position: new THREE.Vector3(x, 0, z),
      parkHeading: Math.PI,
      occupied: false,
      reserved: false,
      vehicle: null,
      ledMesh,
      hitPlane
    };
    hitPlane.userData.slot = slotObj;
    slots.push(slotObj);
  }

  // 4. Zona Parkir Motor Berkanopi (Sisi Barat / Kiri: 10 Slot)
  const canopyGroup = new THREE.Group();
  const canopyX = -20.5;
  const canopyZ = 3.5;
  const canopyLength = 22;
  const canopyWidth = 6.2;

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 });
  [-9.5, 0, 9.5].forEach(dz => {
    [-2.4, 2.4].forEach(dx => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 12), pillarMat);
      pillar.position.set(canopyX + dx, 1.8, canopyZ + dz);
      pillar.castShadow = true;
      canopyGroup.add(pillar);
    });
  });

  const roofMesh = new THREE.Mesh(
    new THREE.BoxGeometry(canopyWidth, 0.18, canopyLength),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88
    })
  );
  roofMesh.position.set(canopyX, 3.65, canopyZ);
  roofMesh.rotation.z = 0.08;
  roofMesh.castShadow = true;
  canopyGroup.add(roofMesh);

  // Strip lampu LED di bawah kanopi motor
  const canopyStripMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.2
  });
  const canopyStrip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, canopyLength - 2), canopyStripMat);
  canopyStrip.position.set(canopyX, 3.48, canopyZ);
  canopyGroup.add(canopyStrip);

  // 1 lampu titik hangat di tengah kanopi (tanpa shadow map agar ringan)
  const canopyLight = new THREE.PointLight(0xfef08a, 0, 28, 1.0);
  canopyLight.position.set(canopyX, 3.2, canopyZ);
  canopyLight.castShadow = false;
  canopyGroup.add(canopyLight);
  streetLights.push({
    bulbMat: canopyStripMat,
    pointLight: canopyLight,
    nightIntensity: 22,
    nightEmissive: 3.0,
    dayEmissive: 0.2
  });

  scene.add(canopyGroup);

  const motoCount = 10;
  const motoStartZ = -5.5;
  const motoSpacing = 2.0;

  for (let i = 0; i < motoCount; i++) {
    const x = canopyX;
    const z = motoStartZ + i * motoSpacing;
    const id = `M-${String(i + 1).padStart(2, '0')}`;

    const divider = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.1), lineMat);
    divider.position.set(x, 0.01, z - 0.95);
    scene.add(divider);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.1
    });
    const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), ledMat);
    ledMesh.position.set(x - 2.3, 2.8, z);
    scene.add(ledMesh);

    const hitPlane = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.2, 1.8),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.0 })
    );
    hitPlane.position.set(x, 0.1, z);
    scene.add(hitPlane);

    const slotObj = {
      id,
      type: 'moto',
      zoneName: 'Kanopi Motor',
      ratePerHour: 2000,
      position: new THREE.Vector3(x, 0, z),
      parkHeading: Math.PI / 2,
      occupied: false,
      reserved: false,
      vehicle: null,
      ledMesh,
      hitPlane
    };
    hitPlane.userData.slot = slotObj;
    slots.push(slotObj);
  }

  // 5. Lampu PJU (castShadow = false agar FPS tetap mulus)
  const lampPositions = [
    [-14, -9.5], [14, -9.5],
    [0, 12.5]
  ];

  lampPositions.forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 6.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    pole.position.set(lx, 3.1, lz);
    pole.castShadow = true;
    scene.add(pole);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 0.2
    });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.6), bulbMat);
    bulb.position.set(lx, 6.2, lz);
    scene.add(bulb);

    const pointLight = new THREE.PointLight(0xfffbeb, 0, 48, 1.0);
    pointLight.position.set(lx, 5.7, lz);
    pointLight.castShadow = false;
    scene.add(pointLight);

    streetLights.push({
      bulbMat,
      pointLight,
      nightIntensity: 32,
      nightEmissive: 3.4,
      dayEmissive: 0.2
    });
  });

  function toggleStreetLights(isNight) {
    streetLights.forEach(l => {
      l.pointLight.intensity = isNight ? l.nightIntensity : 0;
      l.bulbMat.emissiveIntensity = isNight ? l.nightEmissive : l.dayEmissive;
    });
  }

  return { slots, entryGate, exitGate, toggleStreetLights };
}

// Helper visual sorot cahaya depan kendaraan (tanpa SpotLight agar ringan)
function createHeadlightGlow(width = 1.6, length = 6.5) {
  const geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.04, length / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });
  return new THREE.Mesh(geo, mat);
}

// Generator Mesh Mobil 3D Prosedural
export function createCarMesh(colorHex = 0x38bdf8) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.25,
    metalness: 0.55
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.8
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 4.1), bodyMat);
  chassis.position.y = 0.58;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 2.2), bodyMat);
  cabin.position.set(0, 1.15, -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.48, 2.26), glassMat);
  windshield.position.set(0, 1.14, -0.15);
  group.add(windshield);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 1.2
  });
  [-0.65, 0.65].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headMat);
    hl.position.set(lx, 0.64, 2.06);
    group.add(hl);
  });

  const beamGlow = createHeadlightGlow(1.9, 6.5);
  beamGlow.position.set(0, 0, 2.1);
  group.add(beamGlow);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.9
  });
  [-0.65, 0.65].forEach(lx => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.08), tailMat);
    tl.position.set(lx, 0.66, -2.06);
    group.add(tl);
  });

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

  [
    [-0.96, 0.36, 1.25],
    [0.96, 0.36, 1.25],
    [-0.96, 0.36, -1.25],
    [0.96, 0.36, -1.25]
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    group.add(w);
    wheels.push(w);
  });

  group.userData.wheels = wheels;
  group.userData.headMat = headMat;
  group.userData.beamGlow = beamGlow;
  return group;
}

// Generator Mesh Motor 3D Prosedural
export function createMotoMesh(colorHex = 0xf59e0b) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.3,
    metalness: 0.5
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 1.45), bodyMat);
  frame.position.set(0, 0.56, 0);
  frame.castShadow = true;
  group.add(frame);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.75), darkMat);
  seat.position.set(0, 0.82, -0.2);
  group.add(seat);

  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.12), darkMat);
  handlebar.position.set(0, 1.02, 0.48);
  group.add(handlebar);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 1.4
  });
  const headLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.12), headMat);
  headLight.position.set(0, 0.96, 0.56);
  group.add(headLight);

  const beamGlow = createHeadlightGlow(1.0, 4.5);
  beamGlow.position.set(0, 0, 0.6);
  group.add(beamGlow);

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  [0.62, -0.62].forEach(wz => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(0, 0.28, wz);
    w.castShadow = true;
    group.add(w);
    wheels.push(w);
  });

  group.userData.wheels = wheels;
  group.userData.headMat = headMat;
  group.userData.beamGlow = beamGlow;
  return group;
}