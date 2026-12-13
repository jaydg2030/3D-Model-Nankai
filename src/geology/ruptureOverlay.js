// Rupture overlay: a slip-heatmap surface on the megathrust plus a moving
// rupture-front line. Anchored to the fault plane in the shared frame.

import * as THREE from 'three';
import { simState, FAULT, RUPTURE_NUCLEATION } from '../simulation/clock.js';
import { ruptureArrivalFraction, coseismicSlip, PEAK_SLIP_M } from '../simulation/coseismic.js';
import { makeLabel, makeParamGrid } from '../scene/meshUtils.js';
import { MODEL_EXTENT } from './model.js';
import { TRENCH_Z } from './terrain.js';
import { faultPoint } from './faultFrame.js';

export function buildRuptureOverlay(scene) {
  const group = new THREE.Group();

  const W = MODEL_EXTENT.xMax - MODEL_EXTENT.xMin - 10;
  const D0 = -5, D1 = 40; // downdip span of the seismogenic patch (mu)

  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.6,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = makeParamGrid(60, 30, (u, v) => {
    const x = MODEL_EXTENT.xMin + 5 + u * W;
    const p = faultPoint(x, D0 + v * (D1 - D0));
    return { x: p.x, y: p.y + 0.3, z: p.z };
  }, mat);
  mesh.userData.reference = Float32Array.from(mesh.geometry.attributes.position.array);
  group.add(mesh);

  // Bright rupture-front plane sweeping westward along strike.
  const frontMat = new THREE.MeshBasicMaterial({
    color: 0xffd9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
  });
  const L = 30;
  const front = makeParamGrid(2, 24, (u, v) => {
    const p = faultPoint(RUPTURE_NUCLEATION.x, D0 + v * (D1 - D0));
    return { x: p.x, y: p.y + 0.5, z: p.z };
  }, frontMat);
  front.userData.reference = Float32Array.from(front.geometry.attributes.position.array);
  group.add(front);

  const label = makeLabel('Megathrust rupture', 'glabel rupture');
  const lp = faultPoint(RUPTURE_NUCLEATION.x, 16);
  label.position.set(lp.x, lp.y + 2, lp.z);
  group.add(label);

  scene.add(group);
  group.visible = false;

  function update() {
    const phase = simState.phase;
    if (phase === 'interseismic') {
      group.visible = false;
      return;
    }
    group.visible = true;

    const radius = simState.ruptureRadiusKm / 4;
    const rupturing = phase === 'rupture';

    // Recolor vertices by local slip intensity (amber -> red).
    const pos = mesh.geometry.attributes.position;
    const ref = mesh.userData.reference;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = ref[i * 3];
      const p = faultPoint(x, D0 + (ref[i * 3 + 2] - faultPoint(x, D0).z) / 1 + 0);
      // Recover downdip distance from the stored reference z.
      const d = (ref[i * 3 + 2] - TRENCH_Z) / Math.cos(FAULT.dipDeg * Math.PI / 180);
      const arrival = ruptureArrivalFraction(x, p.z, radius);
      const slip = coseismicSlip(x, p.z) * arrival;
      const s = Math.min(1, slip / PEAK_SLIP_M);
      colors[i * 3] = 0.83 + 0.17 * s;
      colors[i * 3 + 1] = 0.33 - 0.13 * s;
      colors[i * 3 + 2] = 0.18 - 0.08 * s;
    }
    mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pos.needsUpdate = true;

    // Front line: visible only while the rupture is actively propagating.
    if (rupturing) {
      frontMat.opacity = 0.85;
      const fx = RUPTURE_NUCLEATION.x - radius * 0.62; // westward bias
      const fpos = front.geometry.attributes.position;
      const fref = front.userData.reference;
      for (let i = 0; i < fpos.count; i++) {
        const p = faultPoint(fx, D0 + (fref[i * 3 + 2] - TRENCH_Z) / Math.cos(FAULT.dipDeg * Math.PI / 180));
        fpos.setXYZ(i, p.x, p.y + 0.5, p.z);
      }
      fpos.needsUpdate = true;
    } else {
      frontMat.opacity = 0;
    }
  }

  return { group, update };
}
