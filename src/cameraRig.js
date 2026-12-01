import * as THREE from 'three';

const PRESETS = {
  overview: {
    pos: new THREE.Vector3(24, 19, 28),
    target: new THREE.Vector3(0, 0.5, -1),
  },
  cars: {
    pos: new THREE.Vector3(-14, 11, 14),
    target: new THREE.Vector3(-9.5, 0.5, -3),
  },
  motos: {
    pos: new THREE.Vector3(15, 9.5, 13),
    target: new THREE.Vector3(9.5, 0.5, -3.5),
  },
};

export function createCameraRig(camera, controls) {
  let activeGoal = null;

  function setPreset(name) {
    const preset = PRESETS[name] || PRESETS.overview;
    activeGoal = {
      pos: preset.pos.clone(),
      target: preset.target.clone(),
    };
  }

  // Batalkan transisi otomatis jika user mulai menggeser kamera manual
  controls.addEventListener('start', () => {
    activeGoal = null;
  });

  function update() {
    if (!activeGoal) return;
    camera.position.lerp(activeGoal.pos, 0.06);
    controls.target.lerp(activeGoal.target, 0.06);

    if (
      camera.position.distanceTo(activeGoal.pos) < 0.08 &&
      controls.target.distanceTo(activeGoal.target) < 0.08
    ) {
      activeGoal = null;
    }
  }

  return { setPreset, update };
}