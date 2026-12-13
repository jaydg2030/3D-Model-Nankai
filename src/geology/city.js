// Simple labeled block-model coastal city on the Kochi plain, used to make
// tsunami inundation visible. Buildings are thin boxes sitting on the
// terrain; the whole group is static in the scene (the terrain beneath is
// deformed by the plate mesh, but at the disclosed amplification the
// mismatch stays within a fraction of a building height).

import * as THREE from 'three';
import { terrainHeightM, COAST_Z } from './terrain.js';
import { makeLabel } from '../scene/meshUtils.js';

export function buildCity(scene) {
  const group = new THREE.Group();

  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0xcfc8b8, roughness: 0.85,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x8a5a44, roughness: 0.7,
  });

  const CX = -15, CZ = 28;   // Kochi plain center (scene units)
  const SPAN = 22;           // city footprint (mu = 88 km... scaled for legibility)

  const positions = [];
  for (let gx = 0; gx < 9; gx++) {
    for (let gz = 0; gz < 7; gz++) {
      const x = CX - SPAN / 2 + (gx + 0.5) * (SPAN / 9);
      const z = CZ - SPAN / 2 + (gz + 0.5) * (SPAN / 7) * 0.7;
      const jitterX = (Math.random() - 0.5) * 0.8;
      const jitterZ = (Math.random() - 0.5) * 0.8;
      const h = 0.35 + Math.random() * 0.55;
      const w = 0.9 + Math.random() * 0.5;
      const d = 0.9 + Math.random() * 0.5;
      const y0 = terrainHeightM(x, z) * 0.00025 * 3;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
      b.position.set(x + jitterX, y0 + h / 2, z + jitterZ);
      group.add(b);
      positions.push(b.position.y);
    }
  }

  const label = makeLabel('Coastal city (Kochi plain)', 'glabel small');
  label.position.set(CX, terrainHeightM(CX, CZ) * 0.00025 * 3 + 2.2, CZ);
  group.add(label);

  scene.add(group);
  return { group, label, buildingMat };
}
