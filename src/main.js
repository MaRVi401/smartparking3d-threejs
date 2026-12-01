import * as THREE from 'three';
import { initScene } from './scene.js';
import { buildParkingEnvironment, createCarMesh, createMotoMesh } from './objects.js';
import { initCameraRig } from './cameraRig.js';
import { initInteraction } from './interaction.js';

const container = document.getElementById('canvas-container');
const { scene, renderer, setNightMode } = initScene(container);
const { slots, entryGate, exitGate, toggleStreetLights } = buildParkingEnvironment(scene);
const { camera, setPreset, update: updateCamera } = initCameraRig(renderer);

const vehicles = [];
let totalRevenue = 0;
let manualGateOverride = false;
let autoTrafficEnabled = true;
let autoSpawnTimer = 2.5;

const VEHICLE_COLORS = [0x38bdf8, 0xf43f5e, 0xf8fafc, 0x94a3b8, 0x10b981, 0xf59e0b, 0xa855f7];

function generatePlate() {
  const letters = 'ABCDEFGHJKLMNPQRSTVWXYZ';
  const rChar = () => letters[Math.floor(Math.random() * letters.length)];
  const num = Math.floor(1000 + Math.random() * 8999);
  return `E ${num} ${rChar()}${rChar()}`;
}

function logActivity(msg) {
  document.getElementById('log-text').textContent = msg;
}

function updateStatsUI() {
  const carSlots = slots.filter(s => s.type === 'car');
  const motoSlots = slots.filter(s => s.type === 'moto');
  const occupiedCars = carSlots.filter(s => s.occupied || s.reserved).length;
  const occupiedMotos = motoSlots.filter(s => s.occupied || s.reserved).length;

  document.getElementById('stat-car').textContent = `${occupiedCars} / ${carSlots.length}`;
  document.getElementById('stat-moto').textContent = `${occupiedMotos} / ${motoSlots.length}`;
  document.getElementById('stat-revenue').textContent = 'Rp ' + totalRevenue.toLocaleString('id-ID');
}

function updateSlotLED(slot) {
  const mat = slot.ledMesh.material;
  if (slot.occupied) {
    mat.color.setHex(0xf43f5e);
    mat.emissive.setHex(0xf43f5e);
  } else if (slot.reserved) {
    mat.color.setHex(0xf59e0b);
    mat.emissive.setHex(0xf59e0b);
  } else {
    mat.color.setHex(0x10b981);
    mat.emissive.setHex(0x10b981);
  }
}

// Menyusun jalur masuk dari gerbang selatan menuju slot tujuan
function buildEntryPath(slot) {
  if (slot.type === 'car') {
    return [
      new THREE.Vector3(-5.0, 0, 19.5),
      new THREE.Vector3(-5.0, 0, 12.0),
      new THREE.Vector3(-5.0, 0, -6.5),
      new THREE.Vector3(slot.position.x, 0, -6.5),
      slot.position.clone()
    ];
  } else {
    return [
      new THREE.Vector3(-5.0, 0, 19.5),
      new THREE.Vector3(-5.0, 0, 13.0),
      new THREE.Vector3(-13.5, 0, 13.0),
      new THREE.Vector3(-13.5, 0, slot.position.z),
      slot.position.clone()
    ];
  }
}

// Menyusun jalur keluar dari slot menuju gerbang keluar (x = +5)
function buildExitPath(slot) {
  if (slot.type === 'car') {
    return [
      new THREE.Vector3(slot.position.x, 0, -6.5),
      new THREE.Vector3(14.5, 0, -6.5),
      new THREE.Vector3(14.5, 0, 12.5),
      new THREE.Vector3(5.0, 0, 12.5),
      new THREE.Vector3(5.0, 0, 26.0)
    ];
  } else {
    return [
      new THREE.Vector3(-13.5, 0, slot.position.z),
      new THREE.Vector3(-13.5, 0, -6.5),
      new THREE.Vector3(14.5, 0, -6.5),
      new THREE.Vector3(14.5, 0, 12.5),
      new THREE.Vector3(5.0, 0, 12.5),
      new THREE.Vector3(5.0, 0, 26.0)
    ];
  }
}

function spawnVehicle(type = 'car') {
  const freeSlots = slots.filter(s => s.type === type && !s.occupied && !s.reserved);
  if (freeSlots.length === 0) {
    logActivity(`Zona ${type === 'car' ? 'Mobil' : 'Motor'} penuh! Tidak ada slot tersedia.`);
    return;
  }

  // Pilih slot kosong terdekat secara acak dari 3 teratas agar alami
  const slot = freeSlots[Math.floor(Math.random() * Math.min(3, freeSlots.length))];
  const color = VEHICLE_COLORS[Math.floor(Math.random() * VEHICLE_COLORS.length)];
  const mesh = type === 'car' ? createCarMesh(color) : createMotoMesh(color);

  mesh.position.set(-5.0, 0, 24.5);
  mesh.rotation.y = Math.PI; // Menghadap utara (-Z)
  scene.add(mesh);

  const vehicle = {
    id: crypto.randomUUID(),
    type,
    plate: generatePlate(),
    mesh,
    slot,
    state: 'entering', // 'entering' | 'parked' | 'exiting'
    waypoints: buildEntryPath(slot),
    speed: type === 'car' ? 8.2 : 7.4,
    parkedAt: null,
    stayDuration: 14 + Math.random() * 18 // Otomatis keluar setelah beberapa saat jika auto traffic aktif
  };

  slot.reserved = true;
  slot.vehicle = vehicle;
  updateSlotLED(slot);
  vehicles.push(vehicle);
  updateStatsUI();
  logActivity(`[MASUK] ${type === 'car' ? 'Mobil' : 'Motor'} (${vehicle.plate}) diarahkan ke ${slot.id}`);
}

function releaseVehicle(slot) {
  const v = slot.vehicle;
  if (!v || v.state !== 'parked') return;

  const elapsedSec = Math.max(1, Math.floor((Date.now() - v.parkedAt) / 1000));
  const simulatedHours = Math.max(1, Math.ceil(elapsedSec / 10));
  const fee = simulatedHours * slot.ratePerHour;
  totalRevenue += fee;

  slot.occupied = false;
  slot.reserved = false;
  slot.vehicle = null;
  updateSlotLED(slot);

  v.state = 'exiting';
  v.waypoints = buildExitPath(slot);
  updateStatsUI();
  logActivity(`[KELUAR] ${v.plate} dari ${slot.id} • Tarif: Rp ${fee.toLocaleString('id-ID')}`);
}

const { updateInspectorUI } = initInteraction({
  camera,
  scene,
  slots,
  setPreset,
  onReleaseVehicle: releaseVehicle
});

// Event Listeners UI
document.getElementById('btn-spawn-car').addEventListener('click', () => spawnVehicle('car'));
document.getElementById('btn-spawn-moto').addEventListener('click', () => spawnVehicle('moto'));

document.getElementById('btn-exit-random').addEventListener('click', () => {
  const occupiedSlots = slots.filter(s => s.occupied && s.vehicle?.state === 'parked');
  if (occupiedSlots.length === 0) {
    logActivity('Belum ada kendaraan yang terparkir untuk dikeluarkan.');
    return;
  }
  const randomSlot = occupiedSlots[Math.floor(Math.random() * occupiedSlots.length)];
  releaseVehicle(randomSlot);
});

document.getElementById('btn-reset').addEventListener('click', () => {
  vehicles.forEach(v => scene.remove(v.mesh));
  vehicles.length = 0;
  slots.forEach(s => {
    s.occupied = false;
    s.reserved = false;
    s.vehicle = null;
    updateSlotLED(s);
  });
  totalRevenue = 0;
  updateStatsUI();
  updateInspectorUI();
  logActivity('Seluruh area parkir berhasil di-reset.');
});

document.getElementById('toggle-auto').addEventListener('change', (e) => {
  autoTrafficEnabled = e.target.checked;
  logActivity(`Auto Traffic Simulator ${autoTrafficEnabled ? 'diaktifkan' : 'dinonaktifkan'}.`);
});

document.getElementById('toggle-night').addEventListener('change', (e) => {
  const isNight = e.target.checked;
  setNightMode(isNight);
  toggleStreetLights(isNight);
  logActivity(`Mode pencahayaan diubah ke ${isNight ? 'Malam (PJU Aktif)' : 'Siang'}.`);
});

document.getElementById('btn-gate-toggle').addEventListener('click', () => {
  manualGateOverride = !manualGateOverride;
  logActivity(`Palang portal ${manualGateOverride ? 'dikunci terbuka secara manual' : 'kembali ke mode sensor otomatis'}.`);
});

// Helper Rotasi Sudut Terpendek
function lerpAngle(a, b, t) {
  let diff = b - a;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return a + diff * t;
}

// Update Pergerakan Kendaraan & Sensor Gerbang
function updateSimulation(dt) {
  let entryTriggered = manualGateOverride;
  let exitTriggered = manualGateOverride;

  for (let i = vehicles.length - 1; i >= 0; i--) {
    const v = vehicles[i];

    // Cek jarak ke sensor gerbang masuk (-5, 16.5) dan keluar (+5, 16.5)
    const distEntry = Math.hypot(v.mesh.position.x - (-5.0), v.mesh.position.z - 16.5);
    const distExit = Math.hypot(v.mesh.position.x - 5.0, v.mesh.position.z - 16.5);
    if (distEntry < 5.2) entryTriggered = true;
    if (distExit < 5.2) exitTriggered = true;

    if (v.state === 'entering' || v.state === 'exiting') {
      if (v.waypoints.length > 0) {
        const target = v.waypoints[0];
        const dx = target.x - v.mesh.position.x;
        const dz = target.z - v.mesh.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.25) {
          v.mesh.position.copy(target);
          v.waypoints.shift();
        } else {
          const desiredYaw = Math.atan2(dx, dz);
          v.mesh.rotation.y = lerpAngle(v.mesh.rotation.y, desiredYaw, Math.min(1, dt * 10));

          const step = Math.min(dist, v.speed * dt);
          v.mesh.position.x += (dx / dist) * step;
          v.mesh.position.z += (dz / dist) * step;

          // Putar roda kendaraan
          v.mesh.userData.wheels?.forEach(w => {
            w.rotation.x += step * 2.6;
          });
        }
      } else {
        if (v.state === 'entering') {
          v.state = 'parked';
          v.parkedAt = Date.now();
          v.mesh.rotation.y = v.slot.parkHeading;
          v.slot.reserved = false;
          v.slot.occupied = true;
          updateSlotLED(v.slot);
          updateStatsUI();
          logActivity(`[TERPARKIR] ${v.plate} menempati slot ${v.slot.id}`);
        } else if (v.state === 'exiting') {
          scene.remove(v.mesh);
          vehicles.splice(i, 1);
        }
      }
    } else if (v.state === 'parked' && autoTrafficEnabled) {
      const parkedSeconds = (Date.now() - v.parkedAt) / 1000;
      if (parkedSeconds > v.stayDuration) {
        releaseVehicle(v.slot);
      }
    }
  }

  // Animasi Rotasi Palang Portal (0 rad = tertutup horizontal, 1.42 rad = terbuka ke atas)
  entryGate.targetAngle = entryTriggered ? -1.42 : 0;
  exitGate.targetAngle = exitTriggered ? 1.42 : 0;

  entryGate.currentAngle += (entryGate.targetAngle - entryGate.currentAngle) * Math.min(1, dt * 7);
  exitGate.currentAngle += (exitGate.targetAngle - exitGate.currentAngle) * Math.min(1, dt * 7);

  entryGate.pivot.rotation.z = entryGate.currentAngle;
  exitGate.pivot.rotation.z = exitGate.currentAngle;

  // Auto Traffic Spawner
  if (autoTrafficEnabled) {
    autoSpawnTimer -= dt;
    if (autoSpawnTimer <= 0) {
      autoSpawnTimer = 3.8 + Math.random() * 3.0;
      const type = Math.random() > 0.45 ? 'moto' : 'car';
      spawnVehicle(type);
    }
  }
}

// Spawn 3 kendaraan awal agar scene langsung hidup saat dibuka
spawnVehicle('car');
setTimeout(() => spawnVehicle('moto'), 900);
setTimeout(() => spawnVehicle('car'), 1800);

// Animation Loop
const clock = new THREE.Clock();
let uiSyncTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  updateSimulation(dt);
  updateCamera(dt);

  // Animasi Pulse Halus pada LED Slot
  const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.08;
  slots.forEach(s => {
    s.ledMesh.scale.setScalar(pulse);
  });

  uiSyncTimer += dt;
  if (uiSyncTimer >= 0.5) {
    uiSyncTimer = 0;
    updateInspectorUI();
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();