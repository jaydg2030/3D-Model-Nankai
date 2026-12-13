import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createScene(container) {
  const width = container.clientWidth;
  const height = container.clientHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1420);
  scene.fog = new THREE.Fog(0x0b1420, 120, 420);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 2000);
  camera.position.set(38, 42, 78);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 8;
  controls.maxDistance = 400;
  controls.target.set(0, -4, 8);

  // Lighting: soft ambient + directional key + gentle fill.
  const ambient = new THREE.AmbientLight(0x8fa5b8, 0.55);
  const key = new THREE.DirectionalLight(0xfff3e0, 1.1);
  key.position.set(60, 90, 40);
  const fill = new THREE.DirectionalLight(0x9fc3e0, 0.35);
  fill.position.set(-50, 30, -60);

  scene.add(ambient, key, fill);

  function onResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  function render() { renderer.render(scene, camera); }

  return { scene, camera, renderer, controls, render, dispose: onResize };
}
