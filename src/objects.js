import * as THREE from 'three';

function createCar(color, name) {
  const car = new THREE.Group();
  car.name = name;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.72, 4.1),
    new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.45 })
  );
  body.position.y = 0.64;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.62, 2.15),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.2 })
  );
  cabin.position.set(0, 1.26, -0.2);
  cabin.castShadow = true;
  car.add(cabin);

  // Lampu depan & belakang
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.7,
  });
  [-0.72, 0.72].forEach((x) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
    lamp.position.set(x, 0.68, 2.07);
    car.add(lamp);
  });

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.6,
  });
  [-0.72, 0.72].forEach((x) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat);
    tail.position.set(x, 0.68, -2.07);
    car.add(tail);
  });

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

  [
    [-1.02, 0.38, 1.28],
    [1.02, 0.38, 1.28],
    [-1.02, 0.38, -1.28],
    [1.02, 0.38, -1.28],
  ].forEach(([x, y, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(x, y, z);
    wheel.castShadow = true;
    car.add(wheel);
    wheels.push(wheel);
  });

  car.userData.wheels = wheels;
  return car;
}

function createMotorcycle(color, name) {
  const moto = new THREE.Group();
  moto.name = name;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.5, 1.55),
    new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.35 })
  );
  frame.position.y = 0.62;
  frame.castShadow = true;
  moto.add(frame);

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.16, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  seat.position.set(0, 0.92, -0.2);
  moto.add(seat);

  const handlebar = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.07, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 })
  );
  handlebar.position.set(0, 1.1, 0.52);
  moto.add(handlebar);

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.15, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 });

  [0.62, -0.62].forEach((z) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(0, 0.3, z);
    wheel.castShadow = true;
    moto.add(wheel);
    wheels.push(wheel);
  });

  moto.userData.wheels = wheels;
  return moto;
}

function createTree(x, z) {
  const tree = new THREE.Group();
  tree.name = 'Pohon Penyejuk Area';
  tree.position.set(x, 0, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.32, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tree.add(trunk);

  const crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
  const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 14), crownMat);
  crown1.position.y = 3.0;
  crown1.castShadow = true;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.0, 14), crownMat);
  crown2.position.y = 4.1;
  crown2.castShadow = true;
  tree.add(crown2);

  return tree;
}

function createGateUnit({ name, position, boothColor, barrierLength }) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(...position);

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.5, 2.1),
    new THREE.MeshStandardMaterial({ color: boothColor, roughness: 0.4 })
  );
  booth.position.y = 1.25;
  booth.castShadow = true;
  group.add(booth);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.25, 2.5),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  roof.position.y = 2.62;
  roof.castShadow = true;
  group.add(roof);

  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.1, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );
  post.position.set(1.55, 0.55, 0);
  post.castShadow = true;
  group.add(post);

  const barrierPivot = new THREE.Group();
  barrierPivot.position.set(1.55, 0.98, 0);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(barrierLength, 0.11, 0.11),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  arm.position.x = barrierLength / 2;
  arm.castShadow = true;
  barrierPivot.add(arm);

  group.add(barrierPivot);
  return { group, barrierPivot };
}

export function createParkingObjects(scene) {
  // 1. Lahan Parkir, Trotoar & Marka
  const lotGroup = new THREE.Group();
  lotGroup.name = 'Area & Marka Parkir';

  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.4, 28),
    new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.88 })
  );
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  lotGroup.add(ground);

  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.5, 30),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 })
  );
  curb.position.y = -0.35;
  curb.receiveShadow = true;
  lotGroup.add(curb);

  // Marka garis slot mobil (kiri atas: x = -15.5 sampai -3.5)
  const carLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i <= 4; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 5.2), carLineMat);
    line.position.set(-15.5 + i * 3.0, 0.01, -8.5);
    lotGroup.add(line);
  }

  // Marka garis slot motor di bawah kanopi (kanan atas: x = 4.5 sampai 15.3)
  const motoLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i <= 6; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 2.8), motoLineMat);
    line.position.set(4.5 + i * 1.8, 0.01, -9);
    lotGroup.add(line);
  }

  // Garis pemisah jalur mobil (kiri) dan motor (kanan)
  const divider = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 18),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 })
  );
  divider.position.set(1.2, 0.07, 1.5);
  divider.receiveShadow = true;
  divider.castShadow = true;
  divider.name = 'Pembatas Jalur Mobil & Motor';
  lotGroup.add(divider);

  scene.add(lotGroup);

  // 2. Gerbang Masuk/Keluar Mobil (Kiri) & Gerbang Khusus Motor (Kanan)
  const carGate = createGateUnit({
    name: 'Gerbang Jalur Mobil',
    position: [-11.5, 0, 9.5],
    boothColor: 0x1d4ed8,
    barrierLength: 4.0,
  });
  scene.add(carGate.group);

  const motoGate = createGateUnit({
    name: 'Gerbang Jalur Motor',
    position: [7.2, 0, 9.5],
    boothColor: 0x0f766e,
    barrierLength: 2.8,
  });
  scene.add(motoGate.group);

  // 3. Kanopi Parkir Motor
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'Kanopi Parkir Motor';
  canopyGroup.position.set(9.9, 0, -9);

  const pillarGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.1, 16);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65 });
  [
    [-5.4, 1.55, -1.5], [5.4, 1.55, -1.5],
    [-5.4, 1.55, 1.5],  [5.4, 1.55, 1.5],
  ].forEach(([x, y, z]) => {
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(x, y, z);
    pillar.castShadow = true;
    canopyGroup.add(pillar);
  });

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.18, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.35 })
  );
  roof.position.y = 3.15;
  roof.rotation.x = 0.07;
  roof.castShadow = true;
  canopyGroup.add(roof);
  scene.add(canopyGroup);

  // 4. Definisi Slot Mobil (4 Slot: A1 - A4)
  const carSlots = [
    { id: 'A1', x: -14.0, z: -8.5, occupied: true, vehicle: null },
    { id: 'A2', x: -11.0, z: -8.5, occupied: true, vehicle: null },
    { id: 'A3', x: -8.0,  z: -8.5, occupied: false, vehicle: null },
    { id: 'A4', x: -5.0,  z: -8.5, occupied: false, vehicle: null },
  ];

  // Isi slot awal A1 & A2
  const initialCar1 = createCar(0xef4444, 'Mobil Sedan Merah (Slot A1)');
  initialCar1.position.set(carSlots[0].x, 0, carSlots[0].z);
  scene.add(initialCar1);
  carSlots[0].vehicle = initialCar1;

  const initialCar2 = createCar(0x10b981, 'Mobil SUV Hijau (Slot A2)');
  initialCar2.position.set(carSlots[1].x, 0, carSlots[1].z);
  scene.add(initialCar2);
  carSlots[1].vehicle = initialCar2;

  // Marker visual tiap slot mobil (scaling berdenyut jika kosong)
  carSlots.forEach((slot) => {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.82, 32),
      new THREE.MeshBasicMaterial({
        color: slot.occupied ? 0xef4444 : 0x22c55e,
        side: THREE.DoubleSide,
      })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(slot.x, 0.03, slot.z);
    marker.name = `Marker Slot Mobil ${slot.id}`;
    scene.add(marker);
    slot.marker = marker;
  });

  // 5. Definisi Slot Motor (6 Slot: M1 - M6)
  const motoSlots = [
    { id: 'M1', x: 5.4,  z: -9, occupied: true, vehicle: null },
    { id: 'M2', x: 7.2,  z: -9, occupied: true, vehicle: null },
    { id: 'M3', x: 9.0,  z: -9, occupied: true, vehicle: null },
    { id: 'M4', x: 10.8, z: -9, occupied: false, vehicle: null },
    { id: 'M5', x: 12.6, z: -9, occupied: false, vehicle: null },
    { id: 'M6', x: 14.4, z: -9, occupied: false, vehicle: null },
  ];

  const motoPalette = [0xf59e0b, 0xec4899, 0x8b5cf6, 0x06b6d4, 0x84cc16, 0xf97316];
  motoSlots.forEach((slot, idx) => {
    if (slot.occupied) {
      const m = createMotorcycle(motoPalette[idx], `Motor Terparkir (${slot.id})`);
      m.position.set(slot.x, 0, slot.z);
      scene.add(m);
      slot.vehicle = m;
    }

    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.55, 28),
      new THREE.MeshBasicMaterial({
        color: slot.occupied ? 0xef4444 : 0x22c55e,
        side: THREE.DoubleSide,
      })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(slot.x, 0.03, slot.z);
    marker.name = `Marker Slot Motor ${slot.id}`;
    scene.add(marker);
    slot.marker = marker;
  });

  // 6. Lampu Jalan & Pohon
  const lampLights = [];
  const lampBulbs = [];

  function addStreetLamp(x, z, name) {
    const lamp = new THREE.Group();
    lamp.name = name;
    lamp.position.set(x, 0, z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 5.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
    );
    pole.position.y = 2.7;
    pole.castShadow = true;
    lamp.add(pole);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bulbMat);
    bulb.position.y = 5.5;
    lamp.add(bulb);

    const pointLight = new THREE.PointLight(0xfde047, 0, 24);
    pointLight.position.set(0, 5.2, 0);
    lamp.add(pointLight);

    scene.add(lamp);
    lampLights.push(pointLight);
    lampBulbs.push(bulb);
  }

  addStreetLamp(-8.5, 1.5, 'Lampu Penerangan Area Mobil');
  addStreetLamp(9.5, 1.5, 'Lampu Penerangan Area Motor');

  scene.add(createTree(-18.5, -6));
  scene.add(createTree(-18.5, 6));
  scene.add(createTree(18.5, -6));
  scene.add(createTree(18.5, 6));

  return {
    carGate,
    motoGate,
    carSlots,
    motoSlots,
    lampLights,
    lampBulbs,
    createCar,
    createMotorcycle,
  };
}