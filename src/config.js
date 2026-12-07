export const STORAGE_KEY = 'smartparking3d:v2';

// Kecepatan waktu simulasi (x real-time). 0 = pause
export const SPEEDS = [0, 1, 60, 600];

// Tarif parkir (Rupiah)
export const RATES = {
  car: { label: 'Mobil', first: 5000, next: 3000, daily: 50000 },
  moto: { label: 'Motor', first: 2000, next: 1000, daily: 15000 },
};

// Jalur kendaraan di sekitar gerbang
export const LANES = {
  car: {
    inX: -8.6, outX: -6.6,
    spawnX: -38, spawnZ: 24, spawnRotation: Math.PI / 2,
    roadEntryZ: 24, roadExitZ: 18.5, exitX: 38,
    stopIn: 12.3, stopOut: 7.0, closeIn: 6.8, closeOut: 13.6,
    speed: 7.0, reverse: 3.6, wheelR: 0.38,
  },
  moto: {
    inX: 9.4, outX: 10.9,
    spawnX: -38, spawnZ: 22, spawnRotation: Math.PI / 2,
    roadEntryZ: 22, roadExitZ: 16.0, exitX: 38,
    stopIn: 11.2, stopOut: 8.1, closeIn: 6.8, closeOut: 12.6,
    speed: 8.5, reverse: 2.4, wheelR: 0.3,
  },
};

export const SLOT_COLORS = { free: 0x22c55e, occupied: 0xef4444, closed: 0xf59e0b };

export const VEHICLE_COLORS = {
  car: [0x3b82f6, 0xa855f7, 0xf97316, 0x14b8a6, 0xef4444, 0x10b981, 0xe2e8f0, 0xfacc15],
  moto: [0x38bdf8, 0xf43f5e, 0xa3e635, 0xfbbf24, 0xc084fc, 0xf97316],
};
