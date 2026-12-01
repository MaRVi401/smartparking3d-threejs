import './style.css';
import * as THREE from 'three';
import { createSceneContext } from './scene.js';
import { createParkingObjects } from './objects.js';
import { createEnvironment } from './environment.js';
import { createCameraRig } from './cameraRig.js';
import { createSimulation } from './simulation.js';
import { createUI } from './ui.js';
import { createInteraction } from './interaction.js';
import { state, hydrate, saveState } from './state.js';

/* ---------- Setup ---------- */
const canvas = document.getElementById('scene-canvas');
const ctx = createSceneContext(canvas);
const objs = createParkingObjects(ctx.scene);
const env = createEnvironment({ ...ctx, ...objs });
const cameraRig = createCameraRig(ctx.camera, ctx.controls);

const hooks = { toast() {}, onReceipt() {}, onVehicleRemoved() {} };
const sim = createSimulation({ scene: ctx.scene, objs, hooks });
const ui = createUI({ objs, sim, cameraRig, env, ctx });
hooks.toast = ui.toast;
hooks.onReceipt = ui.showReceipt;
hooks.onVehicleRemoved = ui.onVehicleRemoved;
createInteraction({ ctx, objs, ui, cameraRig });

/* ---------- Pulihkan data tersimpan / data awal ---------- */
const saved = hydrate();
if (saved) {
  sim.restore(saved);
  state.closedSlots.forEach((id) => {
    const s = objs.slotById.get(id);
    if (s && s.state === 'free') objs.setSlotState(s, 'closed');
  });
} else {
  sim.seedDemo();
}
env.setNight(state.night, true);
ui.markDirty();

/* ---------- Lalu lintas otomatis ---------- */
let autoT = 2;
function autoTraffic(dt) {
  if (!state.auto) return;
  autoT -= dt;
  if (autoT > 0) return;
  autoT = 2.2 + Math.random() * 3.8;

  const type = Math.random() < 0.45 ? 'car' : 'moto';
  if (sim.queueSize(type) >= 2) return;
  const slots = objs.slots.filter((s) => s.type === type && s.state !== 'closed');
  const occ = slots.filter((s) => s.state === 'occupied').length / Math.max(1, slots.length);
  const wantIn = Math.random() < THREE.MathUtils.clamp(1.05 - occ, 0.2, 0.85);
  if (wantIn && occ < 1) { sim.enqueue({ type }); return; }

  const parked = [...state.vehicles.values()]
    .filter((v) => v.type === type && v.status === 'parked')
    .sort((a, b) => a.entryTime - b.entryTime);
  if (!parked.length) return;
  const pick = parked[Math.floor(Math.random() * Math.ceil(parked.length / 2))]; // condong ke yang paling lama
  sim.requestExit(pick.id, false);
}

/* ---------- Riwayat okupansi (grafik) ---------- */
let histT = 0;
function sampleHistory(dt) {
  histT += dt;
  if (histT < 3) return;
  histT = 0;
  const pct = (type) => {
    const list = objs.slots.filter((s) => s.type === type && s.state !== 'closed');
    return list.length ? (list.filter((s) => s.state === 'occupied').length / list.length) * 100 : 0;
  };
  state.history.push({ t: state.simTime, car: pct('car'), moto: pct('moto') });
  if (state.history.length > 60) state.history.shift();
}

/* ---------- Loop utama ---------- */
let last = performance.now();
let elapsed = 0;
let saveT = 0;

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  elapsed += dt;

  state.simTime += dt * 1000 * state.speed;
  sim.update(dt);
  autoTraffic(dt);
  sampleHistory(dt);
  env.update(dt);

  // Marker slot kosong berdenyut (scaling)
  const pulse = 1 + Math.sin(elapsed * 4.5) * 0.14;
  objs.slots.forEach((s) => {
    const k = s.state === 'free' ? pulse : 1;
    s.marker.scale.set(k, k, 1);
  });

  // Cincin penanda objek terpilih
  const sel = ui.getSelection();
  const ring = objs.selectionRing;
  let tx = null;
  let scale = 1;
  if (sel?.kind === 'vehicle') {
    const rec = state.vehicles.get(sel.id);
    if (rec?.obj) { tx = rec.obj.position; scale = rec.type === 'car' ? 1 : 0.58; }
  } else if (sel?.kind === 'slot') {
    const s = objs.slotById.get(sel.id);
    tx = s; // punya x,z
    scale = s.type === 'car' ? 1.05 : 0.6;
  }
  ring.visible = !!tx;
  if (tx) {
    ring.position.set(tx.x, 0.06, tx.z);
    ring.scale.setScalar(scale * (1 + Math.sin(elapsed * 5) * 0.04));
    ring.material.opacity = 0.6 + Math.sin(elapsed * 5) * 0.25;
  }

  ui.frame(dt);
  cameraRig.update(dt);
  ctx.controls.update();
  ctx.render();

  saveT += dt;
  if (saveT > 8) { saveT = 0; if (!window.__noSave) saveState(); }
}

window.addEventListener('beforeunload', () => { if (!window.__noSave) saveState(); });
animate();
