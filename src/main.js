import * as THREE from 'three';
import { createSceneContext } from './scene.js';
import { createParkingObjects } from './objects.js';
import { createCameraRig } from './cameraRig.js';
import { setupInteractions } from './interaction.js';

const canvas = document.getElementById('scene-canvas');
const statusBar = document.getElementById('status-bar');
const carSlotsInfo = document.getElementById('car-slots-info');
const motoSlotsInfo = document.getElementById('moto-slots-info');

const ctx = createSceneContext(canvas);
const objs = createParkingObjects(ctx.scene);
const cameraRig = createCameraRig(ctx.camera, ctx.controls);

const state = {
  carGateOpen: false,
  motoGateOpen: false,
  carJob: null,
  motoJob: null,
};

function refreshSlotStats() {
  const freeCars = objs.carSlots.filter((s) => !s.occupied).length;
  const freeMotos = objs.motoSlots.filter((s) => !s.occupied).length;
  carSlotsInfo.textContent = `${freeCars} / ${objs.carSlots.length}`;
  motoSlotsInfo.textContent = `${freeMotos} / ${objs.motoSlots.length}`;
}

function setStatus(msg) {
  statusBar.textContent = `Status: ${msg}`;
  refreshSlotStats();
}

refreshSlotStats();

setupInteractions({
  ...ctx,
  ...objs,
  cameraRig,
  state,
  onUpdateUI: setStatus,
});

function spinWheels(vehicle, speed) {
  if (!vehicle?.userData?.wheels) return;
  vehicle.userData.wheels.forEach((w) => {
    w.rotation.x -= speed;
  });
}

function stepCarJob(job) {
  const car = job.vehicle;
  const { slot } = job;

  if (job.mode === 'in') {
    if (job.phase === 'toGate') {
      car.position.z -= 0.12;
      car.position.x += (-7.5 - car.position.x) * 0.08;
      spinWheels(car, 0.28);
      if (car.position.z <= 9.5) {
        job.phase = 'toSlot';
      }
    } else if (job.phase === 'toSlot') {
      const dz = slot.z - car.position.z;
      const dx = slot.x - car.position.x;
      car.position.z += Math.sign(dz) * Math.min(Math.abs(dz), 0.13);
      car.position.x += dx * 0.06;
      spinWheels(car, 0.25);

      if (Math.abs(dz) < 0.15 && Math.abs(dx) < 0.15) {
        car.position.set(slot.x, 0, slot.z);
        state.carGateOpen = false;
        state.carJob = null;
        setStatus(`Mobil terparkir di Slot ${slot.id}.`);
      }
    }
  } else if (job.mode === 'out') {
    if (job.phase === 'fromSlot') {
      car.position.z += 0.13;
      car.position.x += (-7.5 - car.position.x) * 0.05;
      spinWheels(car, -0.26);
      if (car.position.z >= 9.5) {
        job.phase = 'exit';
      }
    } else if (job.phase === 'exit') {
      car.position.z += 0.14;
      spinWheels(car, -0.28);
      if (car.position.z >= 16.5) {
        ctx.scene.remove(car);
        state.carGateOpen = false;
        state.carJob = null;
        setStatus(`Mobil dari Slot ${slot.id} telah keluar area.`);
      }
    }
  }
}

function stepMotoJob(job) {
  const moto = job.vehicle;
  const { slot } = job;

  if (job.mode === 'in') {
    if (job.phase === 'toGate') {
      moto.position.z -= 0.13;
      moto.position.x += (10.0 - moto.position.x) * 0.08;
      spinWheels(moto, 0.35);
      if (moto.position.z <= 9.5) {
        job.phase = 'toSlot';
      }
    } else if (job.phase === 'toSlot') {
      const dz = slot.z - moto.position.z;
      const dx = slot.x - moto.position.x;
      moto.position.z += Math.sign(dz) * Math.min(Math.abs(dz), 0.14);
      moto.position.x += dx * 0.07;
      spinWheels(moto, 0.3);

      if (Math.abs(dz) < 0.15 && Math.abs(dx) < 0.15) {
        moto.position.set(slot.x, 0, slot.z);
        state.motoGateOpen = false;
        state.motoJob = null;
        setStatus(`Motor terparkir di Slot ${slot.id}.`);
      }
    }
  } else if (job.mode === 'out') {
    if (job.phase === 'fromSlot') {
      moto.position.z += 0.14;
      moto.position.x += (10.0 - moto.position.x) * 0.06;
      spinWheels(moto, -0.32);
      if (moto.position.z >= 9.5) {
        job.phase = 'exit';
      }
    } else if (job.phase === 'exit') {
      moto.position.z += 0.15;
      spinWheels(moto, -0.35);
      if (moto.position.z >= 16.5) {
        ctx.scene.remove(moto);
        state.motoGateOpen = false;
        state.motoJob = null;
        setStatus(`Motor dari Slot ${slot.id} telah keluar area.`);
      }
    }
  }
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  // Transformasi ROTATION: palang gerbang mobil & motor
  const carGoal = state.carGateOpen ? Math.PI / 2.2 : 0;
  const motoGoal = state.motoGateOpen ? Math.PI / 2.2 : 0;
  objs.carGate.barrierPivot.rotation.z +=
    (carGoal - objs.carGate.barrierPivot.rotation.z) * 0.1;
  objs.motoGate.barrierPivot.rotation.z +=
    (motoGoal - objs.motoGate.barrierPivot.rotation.z) * 0.1;

  // Transformasi TRANSLATION + ROTATION roda
  if (state.carJob) stepCarJob(state.carJob);
  if (state.motoJob) stepMotoJob(state.motoJob);

  // Transformasi SCALING: marker slot kosong berdenyut
  const pulse = 1 + Math.sin(elapsed * 4.5) * 0.18;
  objs.carSlots.forEach((s) => {
    if (!s.occupied) {
      s.marker.scale.set(pulse, pulse, 1);
    } else {
      s.marker.scale.set(1, 1, 1);
    }
  });
  objs.motoSlots.forEach((s) => {
    if (!s.occupied) {
      s.marker.scale.set(pulse, pulse, 1);
    } else {
      s.marker.scale.set(1, 1, 1);
    }
  });

  cameraRig.update();
  ctx.controls.update();
  ctx.renderer.render(ctx.scene, ctx.camera);
}

animate();