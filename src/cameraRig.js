import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const CAMERA_PRESETS = {
  overview: { pos: new THREE.Vector3(26, 24, 30), target: new THREE.Vector3(0, 0, 0) },
  gate: { pos: new THREE.Vector3(0, 7.5, 27), target: new THREE.Vector3(0, 1.2, 15) },
  cars: { pos: new THREE.Vector3(0, 14, -1.5), target: new THREE.Vector3(0, 0.5, -14.5) },
  motos: { pos: new THREE.Vector3(-8, 9.5, 11), target: new THREE.Vector3(-20.5, 1.2, 3.5) },
  top: { pos: new THREE.Vector3(0, 46, 0.5), target: new THREE.Vector3(0, 0, 0) }
};

export function initCameraRig(renderer) {
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 250);
  camera.position.copy(CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.04; // Mencegah kamera tembus ke bawah tanah
  controls.minDistance = 6;
  controls.maxDistance = 75;
  controls.target.copy(CAMERA_PRESETS.overview.target);

  let desiredPos = null;
  let desiredTarget = null;

  function setPreset(key) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    desiredPos = preset.pos.clone();
    desiredTarget = preset.target.clone();
  }

  // Batalkan transisi otomatis jika pengguna menggerakkan mouse secara manual
  controls.addEventListener('start', () => {
    desiredPos = null;
    desiredTarget = null;
  });

  function update(dt) {
    if (desiredPos && desiredTarget) {
      const lerpAlpha = 1 - Math.exp(-5 * dt);
      camera.position.lerp(desiredPos, lerpAlpha);
      controls.target.lerp(desiredTarget, lerpAlpha);

      if (camera.position.distanceTo(desiredPos) < 0.08) {
        desiredPos = null;
        desiredTarget = null;
      }
    }
    controls.update();
  }

  return { camera, controls, setPreset, update };
}