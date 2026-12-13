// Coseismic slip distribution on the megathrust (educational approximation).
// Values are illustrative, shaped to be consistent with the documented 1946
// Showa Nankai patterns (two asperities: Kii Channel offshore and Cape
// Muroto offshore), not with published finite-fault inversions.
// All coordinates are scene units (1 mu = 4 km).

// Peak slip (m) on the two asperities; ~3.2 m peak slip is in the range of
// published Nankai models for M8-class events.
const ASP1 = { x: 38, z: -32, amp: 3.2, sx: 24, sz: 16 };  // Kii Channel asperity
const ASP2 = { x: -24, z: -34, amp: 2.6, sx: 27, sz: 18 }; // Cape Muroto asperity

export const PEAK_SLIP_M = 3.2;

// Slip in meters at scene position (x, z) on the fault plane.
export function coseismicSlip(x, z) {
  const d = z + 45; // downdip distance from the trench axis
  if (d < -8 || d > 55) return 0;
  const g1 = Math.exp(-(((x - ASP1.x) ** 2) / (2 * ASP1.sx ** 2) + ((d - (ASP1.z + 45)) ** 2) / (2 * ASP1.sz ** 2)));
  const g2 = Math.exp(-(((x - ASP2.x) ** 2) / (2 * ASP2.sx ** 2) + ((d - (ASP2.z + 45)) ** 2) / (2 * ASP2.sz ** 2)));
  let s = ASP1.amp * g1 + ASP2.amp * g2;
  // Taper to zero at the trench and at the downdip edge of the source.
  s *= Math.min(1, Math.max(0, d + 8) / 12) * Math.min(1, Math.max(0, 55 - d) / 18);
  return s;
}

// Rupture propagation from the nucleation point (eastern, Kii Channel end),
// preferentially westward along strike. Returns 0..1 slip progress at a
// point for a given rupture-front radius (scene units).
export function ruptureArrivalFraction(x, z, radius) {
  if (radius <= 0) return 0;
  const dx = x - 38;
  const d = z + 45 - 15;
  // Anisotropic distance: preferential westward propagation.
  const dist = Math.sqrt(dx * dx * (dx < 0 ? 0.55 : 1.6) + d * d * 2.2);
  if (dist > radius) return 0;
  const frac = dist / radius;
  // Rise-time smoothing over the final 25% of the front's approach.
  return Math.min(1, frac < 0.75 ? 1 : (1 - frac) / 0.25);
}
