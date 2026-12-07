import * as THREE from 'three';

const lerp = THREE.MathUtils.lerp;

function createStars() {
  const n = 700;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(Math.random() * 0.9 + 0.1); // hanya belahan atas
    const r = 160;
    pos[i * 3] = r * Math.sin(v) * Math.cos(u);
    pos[i * 3 + 1] = r * Math.cos(v);
    pos[i * 3 + 2] = r * Math.sin(v) * Math.sin(u);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(
    geom,
    new THREE.PointsMaterial({
      color: 0xffffff, size: 1.6, sizeAttenuation: false,
      transparent: true, opacity: 0, fog: false, depthWrite: false,
    })
  );
  stars.raycast = () => {};
  stars.visible = false;
  return stars;
}

export function createEnvironment({ scene, ambientLight, hemiLight, dirLight, lampLights, lampBulbs, lightMats }) {
  const stars = createStars();
  scene.add(stars);

  const dayBg = new THREE.Color(0x87ceeb);
  const nightBg = new THREE.Color(0x070b14);
  let factor = 0;
  let target = 0;

  
  function apply(f) {
    scene.background.copy(dayBg).lerp(nightBg, f);
    scene.fog.color.copy(scene.background);

    // Pencahayaan lingkungan: siang tetap normal,
    // malam dibuat lebih terang agar objek tetap terlihat.
    dirLight.intensity = lerp(1.5, 0.3, f);
    ambientLight.intensity = lerp(0.65, 0.34, f);
    hemiLight.intensity = lerp(0.45, 0.25, f);

    // Cahaya dari lampu jalan.
    lampLights.forEach((l) => {
      l.intensity = lerp(0, 36, f);
    });

    // Bola lampu dibuat lebih bercahaya.
    lampBulbs.forEach((b) => {
      b.material.emissiveIntensity = lerp(0.35, 3.2, f);
    });

    // Lampu kendaraan.
    lightMats.head.emissiveIntensity = lerp(0.7, 2.8, f);
    lightMats.tail.emissiveIntensity = lerp(0.6, 2.0, f);

    stars.material.opacity = f;
    stars.visible = f > 0.02;
  }

  return {
    setNight(v, instant = false) {
      target = v ? 1 : 0;
      if (instant) { factor = target; apply(factor); }
    },
    get isNight() { return target === 1; },
    update(dt) {
      if (factor === target) return;
      const step = dt / 1.3;
      factor += THREE.MathUtils.clamp(target - factor, -step, step);
      apply(factor);
    },
  };
}
