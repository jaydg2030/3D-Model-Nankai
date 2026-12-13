// Synthetic terrain and bathymetry for the Nankai Trough region
// (educational approximation). Values are illustrative and simplified —
// not a real elevation dataset — but shaped to match the documented
// geography: the Nankai Trough offshore, the forearc slope, the coasts of
// Shikoku and the Kii Peninsula, and low-lying coastal plains at Kochi.
// All units are scene units (1 mu = 4 km); elevations are in real meters.

import { MODEL_EXTENT } from '../geology/model.js';

// Scene-space trench axis and coastline (geographic reference lines).
export const TRENCH_Z = -45;        // Nankai Trough axis (scene z)
export const COAST_Z = 18;          // nominal coastline (scene z)

// Terrain height (real meters, positive = land) at a scene position.
// Smooth, analytically-defined; used by the plate surface, the ocean
// height field, and the inundation model alike.
export function terrainHeightM(x, z) {
  // Continental shelf and slope: depth grows trench-ward from the coast.
  const coastDist = COAST_Z - z; // >0 onshore, <0 offshore
  if (coastDist > 0) {
    // Onshore: Shikoku / Kii Peninsula relief, rising inland.
    let h = coastDist * 22; // coastal plain rises inland
    // Mountainous interior (Shikoku Mountains around x = -20..40).
    const mtn = Math.exp(-(((x - 10) ** 2) / (2 * 55 ** 2) + ((z - 45) ** 2) / (2 * 22 ** 2)));
    h += 900 * mtn;
    // Kochi plain: low-lying area around (-15, 30) — tsunamigenic.
    const plain = Math.exp(-(((x + 15) ** 2) / (2 * 16 ** 2) + ((z - 28) ** 2) / (2 * 10 ** 2)));
    h *= 1 - 0.75 * plain;
    h += 25 * plain; // a few meters above sea level on the plain
    // Cape Muroto: a small promontory at the SE corner (x < -45, z ~ 12).
    const muroto = Math.exp(-(((x + 62) ** 2) / (2 * 10 ** 2) + ((z - 10) ** 2) / (2 * 6 ** 2)));
    h += 120 * muroto;
    return h;
  }

  // Offshore: depth below sea level (negative values in meters).
  const d = z - COAST_Z; // negative
  let depth;
  if (d > -18) {
    depth = (d / 18) * 180;       // shelf: 0 to -180 m
  } else if (d > -42) {
    depth = -180 - ((d + 18) / 24) * 620; // slope down to -800 m
  } else {
    depth = -800 - Math.min(3200, (-(d + 42)) * 55); // trough floor
  }
  // Nankai Trough axis deepens slightly toward the west (x < 0).
  depth -= Math.max(0, -x) * 1.4;
  // Gentle along-strike undulation so the bathymetry is not perfectly 2D.
  depth += 45 * Math.sin(x * 0.08) * Math.exp(-Math.abs(d + 30) / 25);
  return depth;
}

// Convenience: seafloor depth in scene units (negative y offset).
export function seafloorY(x, z) {
  return terrainHeightM(x, z) * 0.00025 * 3; // meters -> mu, VE x3
}

// Coastline: find z where terrainHeightM = 0 along a column (for labels).
export function coastlineZ(x) {
  let lo = -80, hi = 40;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (terrainHeightM(x, mid) < 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// Land test used by the tsunami and city modules.
export function isLand(x, z) {
  return terrainHeightM(x, z) > 0;
}

export { MODEL_EXTENT };
