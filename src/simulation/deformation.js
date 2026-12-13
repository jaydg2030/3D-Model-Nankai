// Deformation fields for the overriding plate, the seafloor, and the tsunami
// source. All displacements are computed fresh from reference geometry each
// frame — never accumulated on already-deformed positions.
//
// All positions are scene units (1 mu = 4 km). Displacements are real
// meters, converted to scene units by displacementToScene() with the
// phase-dependent amplification disclosed in the UI (interseismic x2000,
// coseismic x1200).

import { simState, FAULT, interseismicCoupling } from '../simulation/clock.js';
import { coseismicSlip, ruptureArrivalFraction } from '../simulation/coseismic.js';
import { M_TO_MU } from '../geology/model.js';

// ─── Interseismic overriding-plate displacement ─────────────────────────────
// Back-slip model (Savage 1983): the locked megathrust accumulates a slip
// deficit, dragging the forearc trench-ward and down (southward-tilting
// subsidence) while the inland region stays comparatively stable.
// p = 0..1 interseismic progress. Returns real meters.

export function interseismicDisplacement(x, z, p) {
  if (p <= 0) return { dx: 0, dy: 0, dz: 0 };

  const downdipKm = Math.max(0, (z - FAULT.zTrench) * 4);
  const coupling = interseismicCoupling(downdipKm);

  // Full-coupling deficit at the end of the interseismic phase: ~2.2 m
  // (47 yr x ~5 cm/yr x 0.9 coupling).
  const deficit = 2.2 * coupling * p;

  // Elastic falloff with distance landward of the locked zone (the rigid
  // inland interior barely responds). Slight offshore boost on the forearc.
  const falloff = Math.exp(-Math.max(0, z - FAULT.zTrench - 15) / 30);
  const offshoreBoost = z < FAULT.zTrench ? 1.15 : 1.0;

  const mag = deficit * falloff * offshoreBoost;
  return {
    dx: 0,
    dy: -mag * 0.55,
    dz: -mag * 0.95, // trench-ward (SE) drag
  };
}

// ─── Coseismic overriding-plate displacement ────────────────────────────────
// Elastic rebound driven by the actual accumulated strain: the surface
// recovers roughly opposite of the interseismic back-slip, weighted by the
// modeled coseismic slip. Spatially varying: southeastward horizontal
// motion, landward-tilting uplift, localized Cape Muroto uplift, Kochi
// subsidence. Returns real meters.

const Muroto = { x: -28, z: -55 };  // offshore of Cape Muroto
const Kochi = { x: -15, z: 30 };    // Kochi plain (inland, subsides)

export function coseismicDisplacement(x, z, ruptureRadius) {
  if (ruptureRadius <= 0) return { dx: 0, dy: 0, dz: 0 };

  const arrival = ruptureArrivalFraction(x, z, ruptureRadius);
  if (arrival <= 0) return { dx: 0, dy: 0, dz: 0 };

  const slip = coseismicSlip(x, z);
  const rebound = slip * arrival;

  // Regional vertical pattern + local geographic constraints.
  const dKochi = Math.exp(-(((x - Kochi.x) ** 2) / (2 * 18 ** 2) + ((z - Kochi.z) ** 2) / (2 * 15 ** 2)));
  const dMuroto = Math.exp(-(((x - Muroto.x) ** 2) / (2 * 14 ** 2) + ((z - Muroto.z) ** 2) / (2 * 11 ** 2)));

  const falloff = Math.exp(-Math.max(0, z - FAULT.zTrench - 20) / 40);
  let dy = rebound * 0.42 * falloff;
  dy += 0.9 * dMuroto * arrival;   // localized Cape Muroto uplift
  dy -= 0.7 * dKochi * arrival;    // Kochi subsidence

  // Horizontal: southeastward (trench-ward, -z) rebound with mild -x.
  const dz = -rebound * 0.85;
  const dx = -rebound * 0.18;

  return { dx, dy, dz };
}

// ─── Postseismic relaxation ─────────────────────────────────────────────────
// Afterslip on the transition zone + viscous mantle relaxation: a slow
// partial recovery of the coseismic displacement toward a small residual.
// q = 0..1 postseismic progress. Returns real meters.

export function postseismicDisplacement(coseismic, q) {
  const relax = 0.25 * q * q * (3 - 2 * q); // ~25% recovery, smoothstep
  return {
    dx: coseismic.dx * relax,
    dy: coseismic.dy * relax,
    dz: coseismic.dz * relax,
  };
}

// ─── Seafloor displacement (tsunami source) ─────────────────────────────────
// Vertical displacement of the seafloor from the rupture model, in real
// meters. This is the shared source of truth for the tsunami: the height
// field's initial condition is set from this field.

export function seafloorVerticalDisplacement(x, z, ruptureRadius) {
  const arrival = ruptureArrivalFraction(x, z, ruptureRadius);
  if (arrival <= 0) return 0;
  const slip = coseismicSlip(x, z);
  const d = z + 45; // downdip distance (scene units) from the trench
  const taper = Math.min(1, Math.max(0, d + 8) / 14) * Math.min(1, Math.max(0, 52 - d) / 20);
  // Vertical displacement ~35% of dip-slip above the asperities.
  let dy = slip * 0.35 * taper * arrival;
  // Mild distal subsidence flanking the uplifted zones (volume balance).
  const inAsperity = Math.max(
    Math.exp(-(((x - 38) ** 2) / (2 * 34 ** 2) + ((d - 13) ** 2) / (2 * 26 ** 2))),
    Math.exp(-(((x + 24) ** 2) / (2 * 36 ** 2) + ((d - 11) ** 2) / (2 * 28 ** 2)))
  );
  dy -= 0.22 * arrival * taper * (1 - inAsperity);
  return dy;
}

// ─── Convenience: total displacement at a point, all phases ────────────────

export function totalDisplacement(x, z) {
  if (simState.phase === 'interseismic') {
    return interseismicDisplacement(x, z, simState.interseismicProgress);
  }
  const radius = simState.ruptureRadiusKm / 4; // km -> scene units
  const co = coseismicDisplacement(x, z, radius);
  if (simState.phase === 'rupture') return co;
  return postseismicDisplacement(co, simState.postseismicProgress);
}

// Convert a geological displacement (real meters) to scene units with the
// phase-dependent display amplification stated in the UI.
export function displacementToScene(d, isCoseismic) {
  const amp = isCoseismic ? 1200 : 2000;
  return {
    x: d.dx * M_TO_MU * amp,
    y: d.dy * M_TO_MU * 3 * amp, // static vertical exaggeration x3
    z: d.dz * M_TO_MU * amp,
  };
}
