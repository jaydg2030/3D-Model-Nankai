// Shared fault-frame helpers. The megathrust strikes along +X and dips
// FAULT.dipDeg landward (+Z). A point at downdip distance d (scene units)
// from the trench axis sits on:
//   y = TRENCH_FLOOR_Y - sin(dip) * d * VE3   (for d >= 0)
//   z = TRENCH_Z + cos(dip) * d
// Seaward of the trench (d < 0) the slab top continues as a near-horizontal
// abyssal shelf at trench-floor depth.
// VE3 = 3: vertical exaggeration for deep structure, disclosed in the UI.

import { FAULT } from '../simulation/clock.js';
import { TRENCH_Z } from './terrain.js';

export const DIP = FAULT.dipDeg * Math.PI / 180;
export const SIN = Math.sin(DIP);
export const COS = Math.cos(DIP);
export const VE3 = 3;

// Displayed trench-floor depth (scene units): ~3.1 km real depth x3 VE.
export const TRENCH_FLOOR_Y = -2.3;

export function faultY(d) {
  if (d < 0) return TRENCH_FLOOR_Y + 0.12; // abyssal shelf, slightly shallower
  return TRENCH_FLOOR_Y - SIN * d * VE3;
}

export function faultZ(d) {
  return TRENCH_Z + (d < 0 ? d : COS * d);
}

// Full 3D point on the slab top surface.
export function faultPoint(x, d) {
  return { x, y: faultY(d), z: faultZ(d) };
}

// Meters -> scene units for static relief (vertical exaggeration x3).
export const TERRAIN_SCALE = 0.00025 * 3;

// Coseismic/seafloor displacement display amplification (disclosed in UI).
export const COSEISMIC_AMP = 1200;
// Interseismic displacement display amplification (disclosed in UI).
export const INTERSEISMIC_AMP = 2000;

// Display scale for coseismic vertical displacement (scene units per meter).
export const COSEISMIC_SCALE = TERRAIN_SCALE * COSEISMIC_AMP; // 0.9 / m
export const INTERSEISMIC_SCALE = TERRAIN_SCALE * INTERSEISMIC_AMP;
