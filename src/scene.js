import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export function createSceneContext(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 50, 125);

  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(24, 19, 28);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // Layer label HTML (plat nomor, slot, gerbang)
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  const ld = labelRenderer.domElement;
  ld.id = 'labels';
  ld.style.position = 'fixed';
  ld.style.inset = '0';
  ld.style.pointerEvents = 'none';
  ld.style.zIndex = '1';
  document.body.appendChild(ld);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 6;
  controls.maxDistance = 65;
  controls.autoRotateSpeed = 0.7;
  controls.target.set(0, 0.5, -1);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.45);
  const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
  dirLight.position.set(20, 32, 18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 90;
  const b = 30;
  dirLight.shadow.camera.left = -b;
  dirLight.shadow.camera.right = b;
  dirLight.shadow.camera.top = b;
  dirLight.shadow.camera.bottom = -b;
  dirLight.shadow.bias = -0.0005;
  scene.add(ambientLight, hemiLight, dirLight);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
  });

  const render = () => {
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  };

  return { scene, camera, renderer, labelRenderer, controls, ambientLight, hemiLight, dirLight, render };
}
