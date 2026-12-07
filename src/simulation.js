import * as THREE from 'three';
import { LANES, VEHICLE_COLORS } from './config.js';
import {
  state, emit, addLog, calcFee, formatPlate, randomPlate, fmtHM, fmtDuration, fmtIDR,
} from './state.js';

const TYPES = ['car', 'moto'];
const LABEL = { car: 'Mobil', moto: 'Motor' };
const clamp = THREE.MathUtils.clamp;
const wrap = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

export function createSimulation({ scene, objs, hooks }) {
  const queues = { car: [], moto: [] };
  const active = { car: null, moto: null };
  const gateOpen = { car: false, moto: false };
  const colorIdx = { car: 0, moto: 0 };

  const ok = (extra = {}) => ({ ok: true, ...extra });
  const fail = (message) => ({ ok: false, message });
  const plateExists = (p) => [...state.vehicles.values()].some((v) => v.plate === p);

  function uniquePlate() {
    for (let i = 0; i < 30; i++) {
      const p = randomPlate();
      if (!plateExists(p)) return p;
    }
    return randomPlate();
  }

  function nextColor(type) {
    const list = VEHICLE_COLORS[type];
    return list[colorIdx[type]++ % list.length];
  }

  function pickSlot(type, preferredId) {
    const free = objs.slots.filter((s) => s.type === type && s.state === 'free');
    if (preferredId) return free.find((s) => s.id === preferredId) || null;
    const laneX = LANES[type].inX;
    return free.sort((a, b) => Math.abs(a.x - laneX) - Math.abs(b.x - laneX))[0] || null;
  }

  /* ---------- API: antrean ---------- */
  function enqueue({ type, plate, slotId }) {
    const p = plate && plate.trim() ? formatPlate(plate) : uniquePlate();
    if (!p) return fail('Format plat tidak valid. Contoh: E 1234 AB');
    if (plateExists(p)) return fail(`Plat ${p} sudah ada di area parkir.`);
    const slot = pickSlot(type, slotId);
    if (!slot) return fail(slotId ? 'Slot yang dipilih tidak tersedia.' : `Parkir ${LABEL[type]} penuh.`);

    const rec = {
      id: `v${state.seq++}`, plate: p, type, slotId: slot.id,
      entryTime: null, color: nextColor(type), status: 'queued', obj: null,
    };
    state.vehicles.set(rec.id, rec);
    slot.vehicleId = rec.id;
    objs.setSlotState(slot, 'occupied');
    queues[type].push({ kind: 'in', id: rec.id });
    addLog('info', `${p} (${LABEL[type]}) antre masuk → slot ${slot.id}`);
    emit();
    return ok({ vehicle: rec });
  }

  function requestExit(id, manual = false) {
    const rec = state.vehicles.get(id);
    if (!rec) return fail('Kendaraan tidak ditemukan.');
    if (rec.status !== 'parked') return fail('Kendaraan belum terparkir / sedang diproses.');
    rec.status = 'exit-queued';
    rec.manualExit = manual;
    queues[rec.type].push({ kind: 'out', id });
    addLog('info', `${rec.plate} meminta keluar dari slot ${rec.slotId}`);
    emit();
    return ok({ vehicle: rec });
  }

  function toggleSlot(id) {
    const s = objs.slotById.get(id);
    if (!s) return fail('Slot tidak ditemukan.');
    if (s.state === 'occupied') return fail('Slot sedang terisi, tidak bisa ditutup.');
    if (s.state === 'closed') {
      objs.setSlotState(s, 'free');
      addLog('info', `Slot ${id} dibuka kembali`);
    } else {
      objs.setSlotState(s, 'closed');
      addLog('warn', `Slot ${id} ditutup (maintenance)`);
    }
    state.closedSlots = objs.slots.filter((x) => x.state === 'closed').map((x) => x.id);
    emit();
    return ok({ closed: s.state === 'closed' });
  }

  const queueSize = (type) => queues[type].length + (active[type] ? 1 : 0);

  /* ---------- Data awal / pemulihan ---------- */
  function placeParked(rec) {
    const slot = objs.slotById.get(rec.slotId);
    rec.obj = objs.createVehicle(rec.type, rec);
    rec.obj.position.set(slot.x, 0, slot.z);
    rec.obj.rotation.y = Math.PI;
    scene.add(rec.obj);
    slot.vehicleId = rec.id;
    objs.setSlotState(slot, 'occupied');
  }

  function restore(list) {
    list.forEach((v) => {
      const slot = objs.slotById.get(v.slotId);
      if (!slot || slot.state !== 'free') return;
      const rec = { ...v, entryTime: v.entryTime ?? state.simTime, status: 'parked', obj: null };
      state.vehicles.set(rec.id, rec);
      placeParked(rec);
    });
  }

  function seedDemo() {
    [['car', 'A1'], ['car', 'A2'], ['moto', 'M1'], ['moto', 'M2'], ['moto', 'M3']].forEach(([type, slotId]) => {
      const rec = {
        id: `v${state.seq++}`, plate: uniquePlate(), type, slotId,
        entryTime: state.simTime - (25 + Math.random() * 170) * 60000,
        color: nextColor(type), status: 'parked', obj: null,
      };
      state.vehicles.set(rec.id, rec);
      placeParked(rec);
    });
    state.counts.in = 5;
    addLog('info', 'Sistem parkir siap. 5 kendaraan sudah berada di area.');
  }

  /* ---------- Jalur kendaraan ---------- */
  function buildPath(job, rec) {
    const L = LANES[rec.type];
    const slot = objs.slotById.get(rec.slotId);
    if (job.kind === 'in') {
      // Kendaraan datang mengikuti jalan utama dari kiri ke kanan,
      // lalu berbelok masuk melalui jalur gerbang masing-masing.
      return [
        { x: -24, z: L.roadEntryZ },
        { x: L.inX - 3.2, z: L.roadEntryZ },
        { x: L.inX - 0.8, z: L.roadEntryZ - 2.0 },
        { x: L.inX, z: 16.2 },
        { x: L.inX, z: L.stopIn, wait: 1.4, act: 'ticket' },
        { x: L.inX, z: L.closeIn, act: 'closeGate' },
        { x: L.inX, z: 3.0 },
        { x: slot.x, z: -0.5 },
        { x: slot.x, z: -4.0 },
        { x: slot.x, z: slot.z, final: true, act: 'park' },
      ];
    }
    return [
      { x: slot.x, z: slot.z + L.reverse, reverse: true, start: 'depart' },
      { x: slot.x, z: 0.5 },
      { x: L.outX, z: 4.5 },
      { x: L.outX, z: L.stopOut, wait: 1.6, act: 'pay+openGate' },
      { x: L.outX, z: L.closeOut, act: 'closeGate' },
      // Setelah melewati gerbang, kendaraan berbelok dan bergabung
      // dengan arus satu arah di jalan utama, bukan menghilang di depan gerbang.
      { x: L.outX + 2.8, z: 16.0 },
      { x: L.outX + 7.0, z: L.roadExitZ },
      { x: 22, z: L.roadExitZ },
      { x: L.exitX, z: L.roadExitZ, act: 'despawn' },
    ];
  }

  function startNext(type) {
    if (active[type] || !queues[type].length) return;
    const job = queues[type].shift();
    const rec = state.vehicles.get(job.id);
    if (!rec) return;
    const L = LANES[type];

    if (job.kind === 'in') {
      rec.obj = objs.createVehicle(type, rec);
      rec.obj.position.set(L.spawnX, 0, L.spawnZ);
      rec.obj.rotation.y = L.spawnRotation;
      rec.obj.scale.setScalar(0.01);
      scene.add(rec.obj);
      rec.status = 'entering';
    }
    Object.assign(job, { rec, type, i: 0, wait: 0, started: false, despawning: false });
    job.path = buildPath(job, rec);
    active[type] = job;
    emit();
  }

  function runAct(job, acts) {
    if (!acts) return;
    const { rec, type } = job;
    const v = rec.obj;
    const slot = objs.slotById.get(rec.slotId);
    String(acts).split('+').forEach((act) => {
      switch (act) {
        case 'ticket':
          rec.entryTime = state.simTime;
          gateOpen[type] = true;
          state.counts.in++;
          addLog('in', `Tiket dicetak ${rec.plate} · ${fmtHM(rec.entryTime)} → slot ${rec.slotId}`);
          break;
        case 'openGate':
          gateOpen[type] = true;
          break;
        case 'closeGate':
          gateOpen[type] = false;
          break;
        case 'park':
          v.position.set(slot.x, 0, slot.z);
          v.rotation.y = Math.PI;
          rec.status = 'parked';
          addLog('in', `${rec.plate} terparkir di slot ${rec.slotId}`);
          if (!state.auto) hooks.toast(`${rec.plate} terparkir di slot ${rec.slotId}`, 'success');
          break;
        case 'depart':
          slot.vehicleId = null;
          objs.setSlotState(slot, 'free');
          rec.status = 'exiting';
          break;
        case 'pay': {
          const dur = state.simTime - rec.entryTime;
          const fee = calcFee(type, dur);
          state.revenue[type] += fee;
          state.counts.out++;
          const tx = {
            plate: rec.plate, type, slotId: rec.slotId,
            entryTime: rec.entryTime, exitTime: state.simTime, durationMs: dur, fee,
          };
          state.transactions.push(tx);
          if (state.transactions.length > 400) state.transactions.shift();
          addLog('pay', `${rec.plate} keluar · ${fmtDuration(dur)} · ${fmtIDR(fee)}`);
          state.vehicles.delete(rec.id);
          if (rec.manualExit) hooks.onReceipt(tx);
          hooks.onVehicleRemoved(rec.id);
          break;
        }
        case 'despawn':
          job.despawning = true;
          break;
        default:
      }
    });
    emit();
  }

  function spin(v, d) {
    const r = v.userData.wheelR;
    v.userData.wheels.forEach((w) => { w.rotation.x += d / r; });
  }

  function arrive(job, wp) {
    runAct(job, wp.act);
    if (wp.wait) job.wait = wp.wait;
    job.i++;
    job.started = false;
    if (job.i >= job.path.length) finish(job);
  }

  function finish(job) {
    if (job.despawning) {
      const v = job.rec.obj;
      if (v) {
        v.remove(v.userData.tag);
        scene.remove(v);
      }
      job.rec.obj = null;
    }
    active[job.type] = null;
    emit();
  }

  function stepJob(job, dt) {
    const v = job.rec.obj;
    if (!v) { active[job.type] = null; return; }
    const L = LANES[job.type];

    // animasi muncul / menghilang
    if (job.despawning) {
      const s = Math.max(0, v.scale.x - dt * 3);
      v.scale.setScalar(Math.max(s, 0.001));
      if (s <= 0) finish(job);
      return;
    }
    if (v.scale.x < 1) v.scale.setScalar(Math.min(1, v.scale.x + dt * 3));
    if (job.wait > 0) { job.wait -= dt; return; }

    const wp = job.path[job.i];
    if (!job.started) { job.started = true; runAct(job, wp.start); }

    const dx = wp.x - v.position.x;
    const dz = wp.z - v.position.z;
    const dist = Math.hypot(dx, dz);
    const precise = wp.final || wp.wait || wp.reverse;
    if (dist <= (precise ? 0.06 : 1.1)) { arrive(job, wp); return; }

    let move = 0;
    if (wp.reverse) {
      // mundur lurus keluar dari slot
      move = Math.min(dist, L.speed * 0.55 * dt);
      v.position.x -= Math.sin(v.rotation.y) * move;
      v.position.z -= Math.cos(v.rotation.y) * move;
      spin(v, -move);
      return;
    }

    const desired = Math.atan2(dx, dz);
    const diff = wrap(desired - v.rotation.y);
    const maxTurn = 2.8 * dt;
    v.rotation.y += clamp(diff, -maxTurn, maxTurn);

    if (dist < 2.2 && (wp.final || wp.wait)) {
      // pendekatan halus ke titik berhenti
      move = Math.min(dist, L.speed * clamp(dist / 2.2, 0.25, 1) * dt);
      v.position.x += (dx / dist) * move;
      v.position.z += (dz / dist) * move;
    } else if (Math.abs(diff) < 1.1) {
      const slow = precise ? clamp(dist / 4, 0.3, 1) : 1;
      move = Math.min(dist, L.speed * Math.cos(diff) * slow * dt);
      v.position.x += Math.sin(v.rotation.y) * move;
      v.position.z += Math.cos(v.rotation.y) * move;
    }
    spin(v, move);
  }

  function update(dt) {
    TYPES.forEach((type) => {
      if (!active[type]) startNext(type);
      if (active[type]) stepJob(active[type], dt);

      const g = objs.gates[type];
      const goal = gateOpen[type] ? Math.PI / 2.2 : 0;
      g.barrierPivot.rotation.z += (goal - g.barrierPivot.rotation.z) * (1 - Math.exp(-7 * dt));
      g.signal.material.color.setHex(gateOpen[type] ? 0x22c55e : 0xef4444);
    });
  }

  return { enqueue, requestExit, toggleSlot, queueSize, restore, seedDemo, update };
}
