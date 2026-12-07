import * as THREE from 'three';

const PRESETS = {
  overview: { pos: new THREE.Vector3(24, 19, 28), target: new THREE.Vector3(0, 0.5, -1) },
  cars: { pos: new THREE.Vector3(-14, 11, 14), target: new THREE.Vector3(-9.5, 0.5, -3) },
  motos: { pos: new THREE.Vector3(15, 9.5, 13), target: new THREE.Vector3(9.5, 0.5, -3.5) },
  gate: { pos: new THREE.Vector3(1, 7.5, 31), target: new THREE.Vector3(1, 1, 9) },
  top: { pos: new THREE.Vector3(0, 50, 8), target: new THREE.Vector3(0, 0, 0) },
  supermarket: {
    pos: new THREE.Vector3(0, 10, -4),
    target: new THREE.Vector3(0, 2.8, -25)
  },
};

export function createCameraRig(camera, controls) {
  let goal = null;
  let followObj = null;
  const tmp = new THREE.Vector3();
  const delta = new THREE.Vector3();

  function setPreset(name) {
    const p = PRESETS[name] || PRESETS.overview;
    goal = { pos: p.pos.clone(), target: p.target.clone() };
  }

  // Terbang mendekat ke suatu titik / objek
  function focusOn(point, dist = 15) {
    const t = point.clone ? point.clone() : new THREE.Vector3(point.x, point.y, point.z);
    t.y = Math.max(0.6, t.y);
    const dir = camera.position.clone().sub(controls.target).normalize();
    dir.y = Math.max(dir.y, 0.5);
    dir.normalize();
    goal = { pos: t.clone().addScaledVector(dir, dist), target: t };
  }

  function follow(obj) {
    followObj = obj || null;
  }

  controls.addEventListener('start', () => { goal = null; });

  function update(dt) {
    if (goal) {
      const k = 1 - Math.exp(-5 * dt);
      camera.position.lerp(goal.pos, k);
      controls.target.lerp(goal.target, k);
      if (camera.position.distanceTo(goal.pos) < 0.08 && controls.target.distanceTo(goal.target) < 0.08) goal = null;
    } else if (followObj) {
      tmp.set(followObj.position.x, 0.8, followObj.position.z);
      delta.subVectors(tmp, controls.target).multiplyScalar(1 - Math.exp(-6 * dt));
      controls.target.add(delta);
      camera.position.add(delta);
    }
  }

  return {
    setPreset, focusOn, follow, update,
    getFollow: () => followObj,
    setAutoRotate(v) { controls.autoRotate = v; },
  };
}
