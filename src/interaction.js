import * as THREE from 'three';

const CAR_COLORS = [0x3b82f6, 0xa855f7, 0xf97316, 0x14b8a6];
const MOTO_COLORS = [0x38bdf8, 0xf43f5e, 0xa3e635, 0xfbbf24, 0xc084fc];

export function setupInteractions({
  scene,
  camera,
  ambientLight,
  hemiLight,
  dirLight,
  lampLights,
  lampBulbs,
  carSlots,
  motoSlots,
  createCar,
  createMotorcycle,
  cameraRig,
  state,
  onUpdateUI,
}) {
  let isNight = false;
  let carColorIdx = 0;
  let motoColorIdx = 0;

  // 1. MOBIL MASUK KE SLOT KOSONG
  document.getElementById('btn-car-in').addEventListener('click', () => {
    if (state.carJob) {
      onUpdateUI('Sedang ada proses antrean mobil berjalan.');
      return;
    }
    const freeSlot = carSlots.find((s) => !s.occupied);
    if (!freeSlot) {
      onUpdateUI('Parkir mobil penuh! Semua slot (A1-A4) terisi.');
      return;
    }

    const color = CAR_COLORS[carColorIdx % CAR_COLORS.length];
    carColorIdx++;
    const car = createCar(color, `Mobil Masuk (Slot ${freeSlot.id})`);
    // Titik spawn di jalur masuk mobil (depan gerbang kiri)
    car.position.set(-7.5, 0, 14.5);
    scene.add(car);

    freeSlot.occupied = true;
    freeSlot.vehicle = car;
    freeSlot.marker.material.color.setHex(0xef4444);

    state.carGateOpen = true;
    state.carJob = {
      mode: 'in',
      vehicle: car,
      slot: freeSlot,
      phase: 'toGate', // toGate -> toSlot -> done
    };
    onUpdateUI(`Mobil menuju Gerbang Masuk (target Slot ${freeSlot.id})...`);
  });

  // 2. MOBIL KELUAR DARI SLOT TERISI
  document.getElementById('btn-car-out').addEventListener('click', () => {
    if (state.carJob) {
      onUpdateUI('Sedang ada proses antrean mobil berjalan.');
      return;
    }
    const occupiedSlot = [...carSlots].reverse().find((s) => s.occupied && s.vehicle);
    if (!occupiedSlot) {
      onUpdateUI('Tidak ada mobil yang sedang terparkir.');
      return;
    }

    const car = occupiedSlot.vehicle;
    occupiedSlot.occupied = false;
    occupiedSlot.vehicle = null;
    occupiedSlot.marker.material.color.setHex(0x22c55e);

    state.carGateOpen = true;
    state.carJob = {
      mode: 'out',
      vehicle: car,
      slot: occupiedSlot,
      phase: 'fromSlot', // fromSlot -> throughGate -> exit
    };
    onUpdateUI(`Mobil dari Slot ${occupiedSlot.id} bersiap keluar...`);
  });

  // 3. MOTOR MASUK KE SLOT KOSONG
  document.getElementById('btn-moto-in').addEventListener('click', () => {
    if (state.motoJob) {
      onUpdateUI('Sedang ada proses antrean motor berjalan.');
      return;
    }
    const freeSlot = motoSlots.find((s) => !s.occupied);
    if (!freeSlot) {
      onUpdateUI('Parkir motor penuh! Semua slot (M1-M6) terisi.');
      return;
    }

    const color = MOTO_COLORS[motoColorIdx % MOTO_COLORS.length];
    motoColorIdx++;
    const moto = createMotorcycle(color, `Motor Masuk (Slot ${freeSlot.id})`);
    // Titik spawn di jalur masuk motor (sisi kanan)
    moto.position.set(10.0, 0, 14.5);
    scene.add(moto);

    freeSlot.occupied = true;
    freeSlot.vehicle = moto;
    freeSlot.marker.material.color.setHex(0xef4444);

    state.motoGateOpen = true;
    state.motoJob = {
      mode: 'in',
      vehicle: moto,
      slot: freeSlot,
      phase: 'toGate',
    };
    onUpdateUI(`Motor menuju Gerbang Motor (target Slot ${freeSlot.id})...`);
  });

  // 4. MOTOR KELUAR DARI SLOT TERISI
  document.getElementById('btn-moto-out').addEventListener('click', () => {
    if (state.motoJob) {
      onUpdateUI('Sedang ada proses antrean motor berjalan.');
      return;
    }
    const occupiedSlot = [...motoSlots].reverse().find((s) => s.occupied && s.vehicle);
    if (!occupiedSlot) {
      onUpdateUI('Tidak ada motor yang sedang terparkir di kanopi.');
      return;
    }

    const moto = occupiedSlot.vehicle;
    occupiedSlot.occupied = false;
    occupiedSlot.vehicle = null;
    occupiedSlot.marker.material.color.setHex(0x22c55e);

    state.motoGateOpen = true;
    state.motoJob = {
      mode: 'out',
      vehicle: moto,
      slot: occupiedSlot,
      phase: 'fromSlot',
    };
    onUpdateUI(`Motor dari Slot ${occupiedSlot.id} bersiap keluar...`);
  });

  // 5. MODE SIANG / MALAM
  document.getElementById('btn-theme').addEventListener('click', () => {
    isNight = !isNight;
    if (isNight) {
      scene.background.setHex(0x070b14);
      scene.fog.color.setHex(0x070b14);
      dirLight.intensity = 0.2;
      ambientLight.intensity = 0.22;
      hemiLight.intensity = 0.15;
      lampLights.forEach((l) => { l.intensity = 22; });
      lampBulbs.forEach((b) => { b.material.emissiveIntensity = 2.2; });
      onUpdateUI('Mode malam aktif: lampu area parkir menyala.');
    } else {
      scene.background.setHex(0x87ceeb);
      scene.fog.color.setHex(0x87ceeb);
      dirLight.intensity = 1.5;
      ambientLight.intensity = 0.65;
      hemiLight.intensity = 0.45;
      lampLights.forEach((l) => { l.intensity = 0; });
      lampBulbs.forEach((b) => { b.material.emissiveIntensity = 0.35; });
      onUpdateUI('Mode siang aktif.');
    }
  });

  // 6. PRESET KAMERA
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      cameraRig.setPreset(btn.dataset.cam);
      onUpdateUI(`Kamera diarahkan ke tampilan: ${btn.textContent}.`);
    });
  });

  document.getElementById('btn-reset-cam').addEventListener('click', () => {
    cameraRig.setPreset('overview');
    onUpdateUI('Kamera direset ke tampilan utama.');
  });

  // 7. RAYCASTING KLIK OBJEK 3D
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  window.addEventListener('click', (event) => {
    if (event.target.closest('.hud')) return;
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj.parent && !obj.name) {
        obj = obj.parent;
      }
      if (obj.name) {
        onUpdateUI(`Objek terpilih: ${obj.name}`);
      }
    }
  });
}