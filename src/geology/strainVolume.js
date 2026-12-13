// Conceptual "Stored Elastic Strain" volume: a translucent, glow-shaded
// shell anchored to the locked megathrust patch. It is explicitly a
// conceptual visualization of accumulated elastic strain — not a literal
// solid object. Its label is visible from the first frame of accumulation
// and remains visible through rupture and release.

import * as THREE from 'three';
import { simState, FAULT } from '../simulation/clock.js';
import { makeLabel, makeParamGrid, applyDeformation } from '../scene/meshUtils.js';
import { MODEL_EXTENT } from './model.js';
import { TRENCH_Z } from './terrain.js';
import { faultPoint, SIN, COS } from './faultFrame.js';

// The locked patch spans the full strike, from near the trench to 15 mu
// downdip. The shell drapes slightly above the slab top over that span.
const D0 = 3, D1 = 15;

export function buildStrainVolume(scene) {
  const W = MODEL_EXTENT.xMax - MODEL_EXTENT.xMin - 24;

  const mat = new THREE.MeshStandardMaterial({
    color: 0xc9a227, emissive: 0xc9a227, emissiveIntensity: 0.15,
    transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = makeParamGrid(28, 10, (u, v) => {
    const x = MODEL_EXTENT.xMin + 12 + u * W;
    const p = faultPoint(x, D0 + v * (D1 - D0));
    return { x: p.x, y: p.y + 0.35, z: p.z };
  }, mat);
  mesh.userData.reference = Float32Array.from(mesh.geometry.attributes.position.array);

  const group = new THREE.Group();
  group.add(mesh);

  const label = makeLabel('Stored Elastic Strain', 'glabel strain');
  const midD = (D0 + D1) / 2;
  label.position.set(0, faultPoint(0, midD).y + 1.4, faultPoint(0, midD).z + 1);
  group.add(label);

  scene.add(group);
  group.visible = false;

  return {
    group, mesh, label,
    update() {
      const strain = simState.storedStrainVolume;
      if (simState.phase === 'interseismic' && strain <= 0.001) {
        group.visible = false;
        return;
      }
      group.visible = true;
      mat.opacity = 0.12 + 0.38 * strain;
      mat.emissiveIntensity = 0.1 + 0.55 * strain;
      mat.color.setHSL(0.12 - 0.04 * strain, 0.85, 0.5);
      mat.emissive.copy(mat.color);
    },
  };
}
