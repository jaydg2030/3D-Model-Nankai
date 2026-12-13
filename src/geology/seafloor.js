// Deformable seafloor strip: the offshore portion of the overriding plate
// between the trench and the coastline. Deformed by the shared coseismic
// seafloor displacement field — the single source of truth for tsunami
// generation. Recomputed from stored reference geometry each frame.

import * as THREE from 'three';
import { simState } from '../simulation/clock.js';
import { seafloorVerticalDisplacement } from '../simulation/deformation.js';
import { terrainHeightM, TRENCH_Z, COAST_Z } from './terrain.js';
import { makeSurfaceGrid, applyDeformation } from '../scene/meshUtils.js';
import { MODEL_EXTENT } from './model.js';
import { TERRAIN_SCALE, COSEISMIC_SCALE } from './faultFrame.js';

export function buildSeafloorStrip(scene) {
  const mesh = makeSurfaceGrid(
    MODEL_EXTENT.xMin, MODEL_EXTENT.xMax,
    TRENCH_Z - 8, COAST_Z + 4,
    80, 48,
    new THREE.MeshStandardMaterial({
      color: 0x55606b, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide,
    })
  );

  // Reference: undeformed bathymetry between the trench and the shore.
  applyDeformation(mesh, (x, y, z) => ({
    x, y: terrainHeightM(x, z) * TERRAIN_SCALE, z,
  }));
  mesh.userData.reference = Float32Array.from(
    mesh.geometry.attributes.position.array
  );

  scene.add(mesh);
  return mesh;
}

// Per-frame seafloor deformation from the shared rupture field.
export function updateSeafloorStrip(mesh) {
  const radius = simState.ruptureRadiusKm / 4; // km -> scene units
  if (radius <= 0) return;
  const pos = mesh.geometry.attributes.position;
  const ref = mesh.userData.reference;
  for (let i = 0; i < pos.count; i++) {
    const x = ref[i * 3], y0 = ref[i * 3 + 1], z = ref[i * 3 + 2];
    const dyM = seafloorVerticalDisplacement(x, z, radius);
    pos.setXYZ(i, x, y0 + dyM * COSEISMIC_SCALE, z);
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

// Reset the seafloor strip to its reference geometry (interseismic frames).
export function resetSeafloorStrip(mesh) {
  applyDeformation(mesh, (x, y, z) => ({ x, y, z }));
}
