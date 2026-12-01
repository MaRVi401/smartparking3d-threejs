import { RATES, STORAGE_KEY } from './config.js';

/* ---------- STATE GLOBAL ---------- */
export const state = {
  simTime: Date.now(), // waktu simulasi (ms epoch)
  speed: 60,
  night: false,
  auto: false,
  seq: 1,
  vehicles: new Map(), // id -> record kendaraan
  revenue: { car: 0, moto: 0 },
  counts: { in: 0, out: 0 },
  transactions: [],
  log: [],
  history: [],
  closedSlots: [],
};

const listeners = new Set();
let saveTimer = 0;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit() {
  listeners.forEach((fn) => fn());
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 500);
}

export function addLog(type, msg) {
  state.log.unshift({ t: state.simTime, type, msg });
  if (state.log.length > 150) state.log.length = 150;
}

/* ---------- PERSISTENSI ---------- */
export function saveState() {
  try {
    const vehicles = [...state.vehicles.values()]
      .filter((v) => v.status !== 'exiting')
      .map(({ id, plate, type, slotId, entryTime, color }) => ({ id, plate, type, slotId, entryTime, color }));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        simTime: state.simTime,
        speed: state.speed,
        night: state.night,
        seq: state.seq,
        revenue: state.revenue,
        counts: state.counts,
        transactions: state.transactions,
        log: state.log,
        history: state.history,
        closedSlots: state.closedSlots,
        vehicles,
      })
    );
  } catch { /* storage penuh / diblokir */ }
}

export function hydrate() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!raw) return null;
    state.simTime = raw.simTime ?? state.simTime;
    state.speed = raw.speed ?? 60;
    state.night = !!raw.night;
    state.seq = raw.seq || 1;
    Object.assign(state.revenue, raw.revenue || {});
    Object.assign(state.counts, raw.counts || {});
    state.transactions = raw.transactions || [];
    state.log = raw.log || [];
    state.history = raw.history || [];
    state.closedSlots = raw.closedSlots || [];
    return raw.vehicles || [];
  } catch {
    return null;
  }
}

export function clearSaved() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

/* ---------- FORMAT ---------- */
const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
export const fmtIDR = (n) => idr.format(n);
const p2 = (n) => String(n).padStart(2, '0');

export function fmtClock(ms) {
  const d = new Date(ms);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
}
export function fmtHM(ms) {
  const d = new Date(ms);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
export function fmtDate(ms) {
  return new Date(ms).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
}
export function fmtStamp(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
export function fmtDuration(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(sec / 60);
  if (min < 1) return `${sec} dtk`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}j ${p2(m)}m` : `${m} mnt`;
}

/* ---------- TARIF ---------- */
export function calcFee(type, ms) {
  const r = RATES[type];
  const HOUR = 3600000;
  const DAY = 86400000;
  const dur = Math.max(0, ms);
  const days = Math.floor(dur / DAY);
  const rem = dur - days * DAY;
  let hours = Math.ceil(rem / HOUR);
  if (days === 0) hours = Math.max(1, hours);
  const partial = hours > 0 ? Math.min(r.first + (hours - 1) * r.next, r.daily) : 0;
  return days * r.daily + partial;
}

/* ---------- PLAT NOMOR ---------- */
export const normalizePlate = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function formatPlate(s) {
  const m = normalizePlate(s).match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/);
  return m ? `${m[1]} ${m[2]}${m[3] ? ' ' + m[3] : ''}` : null;
}

export function randomPlate() {
  const prefix = ['E', 'B', 'D', 'F', 'T', 'Z', 'H', 'L', 'N', 'AB', 'AD', 'R'];
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const num = 100 + Math.floor(Math.random() * 9900);
  return `${pick(prefix)} ${num} ${pick(L)}${pick(L)}`;
}
