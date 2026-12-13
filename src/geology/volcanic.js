// Slow geological-timescale volcanic system: slab dehydration fluids, the
// partial-melt zone in the mantle wedge, and buoyant magma migration toward
// the volcanic arc. Entirely independent of the earthquake timeline — runs
// on its own slow clock (simulated ~100k-year cadence), never triggered by
// the rupture, never appearing or vanishing instantly.

import * as THREE from 'three';
import { FAULT } from '../simulation/clock.js';
import { makeLabel } from '../scene/meshUtils.js';
import { MODEL_EXTENT } from './model.js';
import { TRENCH_Z } from './terrain.js';

const DIP = FAULT.dipDeg * Math.PI / 180;

// Arc position: ~110 km downdip of the trench, at the surface.
const ARC_D = 55;  // mu downdip along the fault
const ARC = {
  x: 0,
  y: -Math.sin(DIP) * ARC_D * 3,
  z: TRENCH_Z + Math.cos(DIP) * ARC_D,
};

// Dehydration depth on the slab: ~80-100 km (here ~35-45 mu downdip).
const DEHYD_D = 40;

export function buildVolcanicSystem(scene) {
  const group = new THREE.Group();

  // 1. Partial-melt zone in the mantle wedge: translucent blob above the
  //    deep slab, below the arc.
  const meltMat = new THREE.MeshStandardMaterial({
    color: 0xd4652f, emissive: 0xd4652f, emissiveIntensity: 0.35,
    transparent: true, opacity: 0.4, depthWrite: false,
  });
  const melt = new THREE.Mesh(new THREE.SphereGeometry(5.5, 24, 18), meltMat);
  melt.scale.set(2.2, 0.7, 1.2);
  const meltD = DEHYD_D - 8;
  melt.position.set(0, -Math.sin(DIP) * meltD * 3 + 3, TRENCH_Z + Math.cos(DIP) * meltD);
  group.add(melt);

  // 2. Fluid-release markers on the slab surface at dehydration depth:
  //    small upward-drifting particles (slow, continuous).
  const fluidGeo = new THREE.BufferGeometry();
  const N = 40;
  const positions = new Float32Array(N * 3);
  const seeds = [];
  for (let i = 0; i < N; i++) {
    seeds.push({
      x: (Math.random() - 0.5) * 90,
      phase: Math.random(),
      speed: 0.35 + Math.random() * 0.4,
    });
  }
  fluidGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const fluidMat = new THREE.PointsMaterial({
    color: 0x9fd8e8, size: 0.7, transparent: true, opacity: 0.75, depthWrite: false,
  });
  const fluids = new THREE.Points(fluidGeo, fluidMat);
  group.add(fluids);

  // 3. Magma diapirs: slow-rising blobs from the melt zone toward the arc.
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xe07b30, emissive: 0xe07b30, emissiveIntensity: 0.5,
    transparent: true, opacity: 0.55, depthWrite: false,
  });
  const diapirs = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), magmaMat);
    group.add(m);
    diapirs.push({ mesh: m, offset: i / 3, xJit: (Math.random() - 0.5) * 20 });
  }

  // 4. Volcanic arc surface marker.
  const arcMat = new THREE.MeshStandardMaterial({
    color: 0x8a4a3a, emissive: 0xe07b30, emissiveIntensity: 0.25, roughness: 0.9,
  });
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 2.4, 20), arcMat);
  arc.position.set(ARC.x, ARC.y + 1.2, ARC.z);
  group.add(arc);

  // Labels.
  const wedgeLabel = makeLabel('Mantle wedge — partial melt', 'glabel small');
  wedgeLabel.position.copy(melt.position).add(new THREE.Vector3(0, 2.5, 0));
  const arcLabel = makeLabel('Volcanic arc', 'glabel small');
  arcLabel.position.set(ARC.x, ARC.y + 4.5, ARC.z);
  const dehydLabel = makeLabel('Slab dehydration (~90 km depth)', 'glabel small');
  dehydLabel.position.set(
    -55,
    -Math.sin(DIP) * DEHYD_D * 3 - 1,
    TRENCH_Z + Math.cos(DIP) * DEHYD_D
  );
  group.add(wedgeLabel, arcLabel, dehydLabel);

  scene.add(group);

  // Slow geological clock, independent of the earthquake timeline.
  let geoTime = 0;

  function update(dt, simSpeed) {
    // Run on geological time regardless of playback, but pause when the
    // user pauses the simulation (the shared clock is still authoritative
    // for visibility).
    geoTime += dt * 0.05;

    // Fluids drift upward from the slab surface at dehydration depth.
    const pos = fluidGeo.attributes.position;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const rise = ((geoTime * s.speed + s.phase) % 1);
      const d = DEHYD_D - rise * 14; // rise ~14 mu (~56 km) toward the wedge
      pos.setXYZ(i,
        s.x,
        -Math.sin(DIP) * d * 3,
        TRENCH_Z + Math.cos(DIP) * d
      );
    }
    pos.needsUpdate = true;

    // Diapirs rise from the melt zone toward the arc on ~inverted cycles.
    for (const d of diapirs) {
      const cyc = (geoTime * 0.12 + d.offset) % 1;
      const dStart = DEHYD_D - 6, dEnd = ARC_D + 2;
      const dd = dStart + (dEnd - dStart) * cyc;
      const x = d.xJit * (1 - cyc);
      d.mesh.position.set(
        x,
        -Math.sin(DIP) * dd * 3 + 1.2,
        TRENCH_Z + Math.cos(DIP) * dd
      );
      const fade = cyc < 0.1 ? cyc / 0.1 : cyc > 0.9 ? (1 - cyc) / 0.1 : 1;
      d.mesh.material = magmaMat;
      d.mesh.visible = true;
      magmaMat.opacity = 0.55 * fade;
    }

    // Gentle pulsing of the melt zone (partial melt is quasi-stable).
    meltMat.opacity = 0.36 + 0.08 * Math.sin(geoTime * 0.7);
  }

  return { group, update, ARC };
}
