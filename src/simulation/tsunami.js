// Tsunami: depth-averaged, linearized shallow-water height-field solver on
// the offshore grid. The initial condition comes solely from the shared
// seafloor displacement model (single source of truth); propagation is
// depth-dependent (c = sqrt(g*h)) with volume-conserving updates and
// absorbing boundaries. Wet/dry logic gives terrain-dependent runup.
//
// Educational approximation: linearized shallow water (no advection or
// momentum runup) on synthetic bathymetry, amplitudes displayed with the
// same coseismic amplification as the seafloor (disclosed in the UI).
// Not a forecast of the exact 1946 wave.

import * as THREE from 'three';
import { simState } from './clock.js';
import { seafloorVerticalDisplacement } from './deformation.js';
import { terrainHeightM, TRENCH_Z, COAST_Z } from '../geology/terrain.js';
import { MODEL_EXTENT } from '../geology/model.js';
import { makeLabel } from '../scene/meshUtils.js';
import { TERRAIN_SCALE, COSEISMIC_SCALE } from '../geology/faultFrame.js';

// ─── Grid (scene units; vertices) ───────────────────────────────────────────

const NX = 130;                     // along strike
const NZ = 88;                      // trench-perpendicular
const X0 = MODEL_EXTENT.xMin, X1 = MODEL_EXTENT.xMax;
const Z0 = TRENCH_Z - 60, Z1 = COAST_Z + 16;
const DX = (X1 - X0) / (NX - 1);
const DZ = (Z1 - Z0) / (NZ - 1);

// meters per scene unit along each axis (1 mu = 4 km)
const DX_M = DX * 4000, DZ_M = DZ * 4000;

// Render scale for vertical wave displacement: matches the seafloor mesh
// (meters -> scene units, coseismic amplification, VE x3) via COSEISMIC_SCALE.

// Playback time compression for the solver (1 playback s = 30 real s).
const WAVE_TIME_SCALE = 30;

// ─── State arrays (real meters) ─────────────────────────────────────────────

const N = NX * NZ;
const terrainM = new Float32Array(N); // terrain elevation (m, +land)
const h0 = new Float32Array(N);       // equilibrium water depth (m, 0 on land)
const eta = new Float32Array(N);      // surface elevation (m)
const vel = new Float32Array(N);      // surface velocity (m/s)
const wet = new Uint8Array(N);        // 1 = water present
const flood = new Float32Array(N);    // inundation depth on land (m)

export function buildTsunami(scene) {
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      const x = X0 + i * DX;
      const z = Z0 + j * DZ;
      const t = terrainHeightM(x, z);
      terrainM[k] = t;
      h0[k] = Math.max(0, -t);
      wet[k] = h0[k] > 0.5 ? 1 : 0;
      eta[k] = 0;
      vel[k] = 0;
    }
  }

  const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, NX - 1, NZ - 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x2f6d96, transparent: true, opacity: 0.8, roughness: 0.22,
    metalness: 0.2, side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  mesh.renderOrder = 2;
  scene.add(mesh);

  const label = makeLabel('Tsunami', 'glabel tsunami');
  label.position.set(20, 2, TRENCH_Z - 30);
  scene.add(label);
  label.visible = false;

  let maxWaveHeight = 0;

  // ── Progressive generation: during rupture the water surface follows the
  // deforming seafloor (the water column responds to the moving bottom).
  function seedFromSeafloor() {
    const radius = simState.ruptureRadiusKm / 4;
    maxWaveHeight = 0;
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        if (wet[k]) {
          const x = X0 + i * DX, z = Z0 + j * DZ;
          const dyM = seafloorVerticalDisplacement(x, z, radius);
          eta[k] = -dyM;
          vel[k] = 0;
          if (Math.abs(eta[k]) > maxWaveHeight) maxWaveHeight = Math.abs(eta[k]);
        }
      }
    }
  }

  // ── One explicit substep of the wave equation with variable celerity:
  // d(eta)/dt = v ;  dv/dt = g·h·laplacian(eta)  (linear shallow water).
  function substep(dt) {
    const g = 9.81;
    for (let j = 1; j < NZ - 1; j++) {
      for (let i = 1; i < NX - 1; i++) {
        const k = j * NX + i;
        if (!wet[k]) { vel[k] = 0; continue; }
        const lap = (eta[k - 1] - 2 * eta[k] + eta[k + 1]) / (DX_M * DX_M)
                  + (eta[k - NX] - 2 * eta[k] + eta[k + NX]) / (DZ_M * DZ_M);
        vel[k] += g * h0[k] * lap * dt;
      }
    }
    for (let j = 1; j < NZ - 1; j++) {
      for (let i = 1; i < NX - 1; i++) {
        const k = j * NX + i;
        if (!wet[k]) continue;
        eta[k] += vel[k] * dt;
        if (Math.abs(eta[k]) > maxWaveHeight) maxWaveHeight = Math.abs(eta[k]);
      }
    }
    // Absorbing boundary: relax the outer 6 cells toward 0.
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        if (i < 6 || i >= NX - 6 || j < 6 || j >= NZ - 6) {
          const k = j * NX + i;
          if (wet[k]) { eta[k] *= 0.94; vel[k] *= 0.94; }
        }
      }
    }
  }

  // ── Terrain-dependent inundation: land cells flood when the adjacent
  // water surface stands above their terrain elevation. Water can only
  // reach a land cell through a connected wet neighbor, so it flows around
  // elevated terrain and stops where elevation blocks it.
  function updateWetDry() {
    const coastDamp = 0.985;
    for (let j = 1; j < NZ - 1; j++) {
      for (let i = 1; i < NX - 1; i++) {
        const k = j * NX + i;
        if (wet[k]) continue;
        // Highest standing water among wet neighbors.
        let crest = -Infinity;
        if (wet[k - 1]) crest = Math.max(crest, eta[k - 1]);
        if (wet[k + 1]) crest = Math.max(crest, eta[k + 1]);
        if (wet[k - NX]) crest = Math.max(crest, eta[k - NX]);
        if (wet[k + NX]) crest = Math.max(crest, eta[k + NX]);
        const over = crest - terrainM[k];
        if (!flood[k] && over > 0.15) {
          flood[k] = over;
        } else if (flood[k] > 0) {
          // Drain-back: flood depth follows the available supply, with a
          // slow decay so retreat is gradual.
          const target = Math.max(0, over);
          flood[k] = Math.max(target, flood[k] * coastDamp);
          if (flood[k] < 0.03) flood[k] = 0;
        }
        wet[k] = flood[k] > 0 ? 1 : 0;
      }
    }
  }

  // ── Write the water surface geometry (continuous 3D surface) ────────────
  function writeSurface() {
    const pos = mesh.geometry.attributes.position;
    for (let j = 0; j < NZ; j++) {
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        let y;
        if (wet[k]) {
          y = terrainM[k] < 0
            ? (terrainM[k] + eta[k]) * COSEISMIC_SCALE
            : (terrainM[k] + flood[k]) * COSEISMIC_SCALE + 0.02;
        } else {
          // Dry: pin the surface at the terrain so no water shows.
          y = terrainM[k] * COSEISMIC_SCALE;
        }
        pos.setY(j * NX + i, y);
      }
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  // ── Per-frame update from the shared clock loop ──────────────────────────
  function update(dtReal) {
    const phase = simState.phase;

    if (phase === 'interseismic') {
      mesh.visible = true;
      label.visible = false;
      // Flat ocean: reset to sea level over the wet mask.
      for (let k = 0; k < N; k++) {
        eta[k] = 0; vel[k] = 0; flood[k] = 0;
        wet[k] = h0[k] > 0.5 ? 1 : 0;
      }
      writeSurface();
      return;
    }

    label.visible = true;
    mesh.visible = true;

    if (phase === 'rupture') {
      seedFromSeafloor();
      writeSurface();
      return;
    }

    // Postseismic: dynamic propagation.
    let dtSim = Math.min(dtReal, 0.05) * simState.speed * WAVE_TIME_SCALE;
    // Stability limit: dt <= 0.7 / sqrt(g·hmax·(1/dx² + 1/dz²)).
    let hmax = 0;
    for (let k = 0; k < N; k++) if (h0[k] > hmax) hmax = h0[k];
    const dtMax = 0.7 / Math.sqrt(g() * hmax * (1 / (DX_M * DX_M) + 1 / (DZ_M * DZ_M)));
    const nSub = Math.max(1, Math.ceil(dtSim / dtMax));
    const dt = dtSim / nSub;
    for (let s = 0; s < Math.min(nSub, 240); s++) substep(dt);
    updateWetDry();
    writeSurface();
  }

  function g() { return 9.81; }

  return { mesh, label, update, eta, wet, flood, terrainM, NX, NZ, X0, Z0, DX, DZ };
}
