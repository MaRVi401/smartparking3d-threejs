import * as THREE from 'three';

export function createProceduralAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e242b';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.floor(22 + Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.anisotropy = 8;
  return texture;
}

export function initScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbeafe);
  scene.fog = new THREE.FogExp2(0xdbeafe, 0.0085);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x334155, 0.85);
  hemiLight.position.set(0, 40, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
  sunLight.position.set(28, 42, 24);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 110;
  const d = 34;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  function setNightMode(isNight) {
    if (isNight) {
      scene.background.setHex(0x050811);
      scene.fog.color.setHex(0x050811);
      hemiLight.intensity = 0.32;
      hemiLight.color.setHex(0x38bdf8);
      hemiLight.groundColor.setHex(0x1e293b);
      sunLight.intensity = 0.28;
      sunLight.color.setHex(0x93c5fd);
      renderer.toneMappingExposure = 1.28;
    } else {
      scene.background.setHex(0xdbeafe);
      scene.fog.color.setHex(0xdbeafe);
      hemiLight.intensity = 0.85;
      hemiLight.color.setHex(0xf0f9ff);
      hemiLight.groundColor.setHex(0x334155);
      sunLight.intensity = 1.8;
      sunLight.color.setHex(0xfffbeb);
      renderer.toneMappingExposure = 1.05;
    }
  }

  return { scene, renderer, sunLight, hemiLight, setNightMode };
}