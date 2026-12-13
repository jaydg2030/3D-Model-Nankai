// Geological structures: Philippine Sea slab, overriding plate, mantle
// wedge, and static mantle layers. Every deformable mesh stores its
// reference geometry and is recomputed from it each frame.
//
// Fault frame: the megathrust strikes along +X, dips 12° landward (+Z).
// The trench axis sits at scene z = TRENCH_Z; sea level is y = 0.
// See faultFrame.js for the dip geometry and disclosed scale factors.

import * as THREE from 'three';
import { FAULT } from '../simulation/clock.js';
import { terrainHeightM, TRENCH_Z } from './terrain.js';
import { makeSurfaceGrid, makeParamGrid, applyDeformation } from '../scene/meshUtils.js';
import { MODEL_EXTENT } from './model.js';
import { faultPoint, SIN, COS, TERRAIN_SCALE } from './faultFrame.js';

// ─── Philippine Sea slab ─────────────────────────────────────────────────────
// Continuous surface following the megathrust from a seaward abyssal shelf
// through the trench to ~110 km depth (vertical exaggeration x3), plus a
// parallel underside surface for visible thickness. The slab's shape never
// deforms and it is never ruptured — it converges as a rigid body.

export function buildSlab(scene) {
  const group = new THREE.Group();
  const W = MODEL_EXTENT.xMax - MODEL_EXTENT.xMin;
  const mat = new THREE.MeshStandardMaterial({
    color: 0x3c4f5e, roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide,
  });

  // d (downdip distance) runs from -25 (seaward shelf) to 105 mu (~420 km).
  const d0 = -25, d1 = 105;
  const top = makeParamGrid(72, 56, (u, v) => {
    const x = MODEL_EXTENT.xMin + u * W;
    return faultPoint(x, d0 + v * (d1 - d0));
  }, mat);

  // Underside: 8 km-thick oceanic crust (VE x3), offset along the fault
  // normal (down-landward side of the dipping plane).
  const thick = 8 * 0.25 * 3;
  const bottom = makeParamGrid(72, 56, (u, v) => {
    const x = MODEL_EXTENT.xMin + u * W;
    const p = faultPoint(x, d0 + v * (d1 - d0));
    return { x: p.x, y: p.y - COS * thick, z: p.z - SIN * thick };
  }, mat);

  group.add(top, bottom);
  scene.add(group);
  return { group, top, bottom };
}

// ─── Overriding continental plate ───────────────────────────────────────────
// Subdivided surface from the trench axis to the onshore edge; the top
// surface carries terrain relief. Deformed each frame by the shared
// displacement field (main.js), always from the stored reference.

export function buildOverridingPlate(scene) {
  const mesh = makeSurfaceGrid(
    MODEL_EXTENT.xMin, MODEL_EXTENT.xMax,
    TRENCH_Z - 4, MODEL_EXTENT.zMax,
    96, 72,
    new THREE.MeshStandardMaterial({
      color: 0x7d8f6b, roughness: 0.8, metalness: 0.05, side: THREE.DoubleSide,
    })
  );

  // Reference geometry = undeformed terrain relief (world coordinates).
  applyDeformation(mesh, (x, y, z) => ({
    x, y: terrainHeightM(x, z) * TERRAIN_SCALE, z,
  }));
  mesh.userData.reference = Float32Array.from(
    mesh.geometry.attributes.position.array
  );

  scene.add(mesh);
  return mesh;
}

// ─── Mantle wedge (above the slab, below the continental crust) ────────────
// Translucent surface draped just above the slab top, from the trench to
// ~60 mu downdip (where the wedge thins against the lithosphere).

export function buildMantleWedge(scene) {
  const W = MODEL_EXTENT.xMax - MODEL_EXTENT.xMin;
  const mesh = makeParamGrid(48, 32, (u, v) => {
    const x = MODEL_EXTENT.xMin + u * W;
    const p = faultPoint(x, 4 + v * 56);
    return { x: p.x, y: p.y + 0.5, z: p.z };
  }, new THREE.MeshStandardMaterial({
    color: 0xb3543f, roughness: 0.9, transparent: true, opacity: 0.4,
    side: THREE.DoubleSide, depthWrite: false,
  }));
  scene.add(mesh);
  return mesh;
}

// ─── Static cross-section layers: lithospheric mantle + asthenosphere ──────

export function buildMantleLayers(scene) {
  const group = new THREE.Group();
  const W = MODEL_EXTENT.xMax - MODEL_EXTENT.xMin;

  const lith = new THREE.Mesh(
    new THREE.BoxGeometry(W, 20, 140),
    new THREE.MeshStandardMaterial({ color: 0x6e5a4e, roughness: 0.95, transparent: true, opacity: 0.32, depthWrite: false })
  );
  lith.position.set(0, -32, 5);

  const asth = new THREE.Mesh(
    new THREE.BoxGeometry(W, 70, 240),
    new THREE.MeshStandardMaterial({ color: 0x4a342c, roughness: 1.0, transparent: true, opacity: 0.26, depthWrite: false })
  );
  asth.position.set(0, -78, 0);

  group.add(lith, asth);
  scene.add(group);
  return group;
}
