// Main entry point: one render loop, one authoritative clock, one shared
// deformation state. Every module reads simState; no module keeps its own
// independent animation clock (the volcanic system's slow geological clock
// is explicitly separate by design and disclosed as such).

import './style.css';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { createScene } from './scene/scene.js';
import { simState, updateClock, T_INTERSEISMIC } from './simulation/clock.js';
import { totalDisplacement, displacementToScene } from './simulation/deformation.js';
import { buildSlab, buildOverridingPlate, buildMantleWedge, buildMantleLayers } from './geology/structures.js';
import { buildStrainVolume } from './geology/strainVolume.js';
import { buildVolcanicSystem } from './geology/volcanic.js';
import { buildSeafloorStrip, updateSeafloorStrip, resetSeafloorStrip } from './geology/seafloor.js';
import { buildCity } from './geology/city.js';
import { buildRuptureOverlay } from './geology/ruptureOverlay.js';
import { buildLabels } from './geology/labels.js';
import { buildTsunami } from './simulation/tsunami.js';
import { initUI } from './ui/timeline.js';
import { MODEL_EXTENT } from './geology/model.js';
import { TRENCH_Z } from './geology/terrain.js';

// ─── Scene setup ────────────────────────────────────────────────────────────

const container = document.getElementById('scene');
const { scene, camera, renderer, controls, render } = createScene(container);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(labelRenderer.domElement);

// ─── Build the geological system ────────────────────────────────────────────

const slab = buildSlab(scene);
const plate = buildOverridingPlate(scene);
const wedge = buildMantleWedge(scene);
buildMantleLayers(scene);
const strain = buildStrainVolume(scene);
const volcano = buildVolcanicSystem(scene);
const seafloor = buildSeafloorStrip(scene);
const city = buildCity(scene);
const rupture = buildRuptureOverlay(scene);
const labels = buildLabels(scene);
const tsunami = buildTsunami(scene);

// ─── Per-frame updates ──────────────────────────────────────────────────────

// Overriding plate: interseismic + coseismic + postseismic deformation,
// always recomputed from the stored reference geometry (never accumulated).
function updatePlate() {
  const pos = plate.geometry.attributes.position;
  const ref = plate.userData.reference;
  const isCo = simState.phase !== 'interseismic';
  for (let i = 0; i < pos.count; i++) {
    const x0 = ref[i * 3] + MODEL_EXTENT.xMin;
    const z0 = ref[i * 3 + 2] + TRENCH_Z;
    const y0 = ref[i * 3 + 1];
    const d = totalDisplacement(x0, z0);
    const s = displacementToScene(d, isCo);
    pos.setXYZ(i, x0 + s.x, y0 + s.y, z0 + s.z);
  }
  pos.needsUpdate = true;
  plate.geometry.computeVertexNormals();
}

// ─── Render loop ────────────────────────────────────────────────────────────

const ui = initUI();

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  updateClock(dt);

  updatePlate();
  if (simState.phase === 'interseismic') {
    resetSeafloorStrip(seafloor);
  } else {
    updateSeafloorStrip(seafloor);
  }
  strain.update();
  rupture.update();
  tsunami.update(dt);
  volcano.update(dt, simState.speed);
  labels.update();
  ui.update();

  controls.update();
  render();
  labelRenderer.render(scene, camera);
}
requestAnimationFrame(animate);
