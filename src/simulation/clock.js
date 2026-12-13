// ─── Simulation timeline (seconds of simulation time) ───────────────────────
// One authoritative clock drives everything. Total cycle ≈ 46 years.

export const T_INTERSEISMIC = 450;   // years 1900-1946 as 450 s of playback
export const T_RUPTURE = 20;         // rupture + coseismic rebound
export const T_TSUNAMI = 380;        // tsunami propagation + postseismic

export const T_TOTAL = T_INTERSEISMIC + T_RUPTURE + T_TSUNAMI;

export const YEAR_START = 1900;

// Mutable global state; read by all modules each frame.
export const simState = {
  t: 0,                    // seconds since simulation start
  playing: false,
  speed: 1,
  phase: 'interseismic',   // 'interseismic' | 'rupture' | 'postseismic'
  interseismicProgress: 0, // 0..1 within the interseismic phase
  ruptureProgress: 0,      // 0..1 within the rupture phase
  postseismicProgress: 0,  // 0..1 within the postseismic phase
  convergedMeters: 0,      // total plate convergence since 1900 (real meters)
  lockedSlipDeficitMeters: 0, // slip deficit on locked patch (real meters)
  strainEnergyFraction: 0, // 0..1 of the strain that will be released
  ruptureRadiusKm: 0,      // propagation radius of the rupture front (km)
  tsunamiActive: false,
};

export function phaseOf(t) {
  if (t < T_INTERSEISMIC) return 'interseismic';
  if (t < T_INTERSEISMIC + T_RUPTURE) return 'rupture';
  return 'postseismic';
}

export function phaseProgress(t) {
  if (t < T_INTERSEISMIC) return { p: t / T_INTERSEISMIC, phase: 'interseismic' };
  if (t < T_INTERSEISMIC + T_RUPTURE) {
    return { p: (t - T_INTERSEISMIC) / T_RUPTURE, phase: 'rupture' };
  }
  return {
    p: (t - T_INTERSEISMIC - T_RUPTURE) / T_TSUNAMI,
    phase: 'postseismic',
  };
}

// Date label from simulation time.
export function dateLabel(t) {
  const { phase, p } = phaseProgress(t);
  let year;
  if (phase === 'interseismic') {
    year = YEAR_START + p * 47;
  } else if (phase === 'rupture') {
    year = 1946 + (p * 2) / 365; // ~2 day window: mainshock + early afterslip
  } else {
    year = 1947 + p * 9; // late Dec 1946 -> ~1956
  }
  const y = Math.floor(year);
  const frac = year - y;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = Math.min(11, Math.floor(frac * 12));
  return `${monthNames[m]} ${y}`;
}

export function phaseLabel(phase) {
  switch (phase) {
    case 'interseismic': return 'BEFORE — interseismic strain accumulation';
    case 'rupture': return 'DURING — megathrust rupture & elastic rebound';
    case 'postseismic': return 'AFTER — tsunami propagation & postseismic relaxation';
    default: return '';
  }
}

// ─── Fault geometry (scene units; 1 mu = 4 km) ──────────────────────────────
// Megathrust striking along +X (N65E), dipping 12° landward (+Z). The trench
// axis sits at z = -45; the seismogenic patch extends to z ≈ +10 (40 km
// downdip, ~25 km depth at 12° dip with vertical exaggeration x3).

export const FAULT = {
  xMin: -125, xMax: 125,  // along strike
  zTrench: -45,           // trench axis
  zDownDipMax: 10,        // landward edge of the seismogenic patch
  dipDeg: 12,
  // Full locking offshore; coupling tapers through a transition zone to a
  // creep floor of 0.15 — the deep interface is never fully free-slipping.
  lockedDowndipMax: 15,   // downdip km with full locking
  transitionDowndipMax: 35, // downdip km over which coupling tapers
  couplingFloor: 0.15,
};

// Coupling (interseismic) at a downdip distance from the trench (km).
export function interseismicCoupling(downdipKm) {
  const { lockedDowndipMax, transitionDowndipMax, couplingFloor } = FAULT;
  if (downdipKm <= lockedDowndipMax) return 1;
  if (downdipKm >= transitionDowndipMax) return couplingFloor;
  const f = (downdipKm - lockedDowndipMax) / (transitionDowndipMax - lockedDowndipMax);
  return 1 - f * (1 - couplingFloor);
}

// Nucleation point: eastern end of the source region (near the Kii Channel).
export const RUPTURE_NUCLEATION = { x: 38, z: -30 }; // scene units

// Hypocentral depth for display (km).
export const HYPO_DEPTH_KM = 25;

// ─── Clock update ────────────────────────────────────────────────────────────

// Real convergence rate of the Philippine Sea Plate relative to SW Japan.
const CM_PER_YEAR = 5.5;
const DISPLAY_YEARS_PER_SECOND = 47 / T_INTERSEISMIC;

export function updateClock(dtReal) {
  if (simState.playing) {
    simState.t = Math.min(T_TOTAL, simState.t + dtReal * simState.speed);
    if (simState.t >= T_TOTAL) simState.playing = false;
  }
  const { phase, p } = phaseProgress(simState.t);
  simState.phase = phase;
  simState.interseismicProgress = phase === 'interseismic' ? p : 1;
  simState.ruptureProgress = phase === 'rupture' ? p : (phase === 'postseismic' ? 1 : 0);
  simState.postseismicProgress = phase === 'postseismic' ? p : 0;

  const yearsElapsed = simState.t * DISPLAY_YEARS_PER_SECOND;

  // Total real plate convergence since 1900 (meters).
  simState.convergedMeters = (yearsElapsed * CM_PER_YEAR) / 100;

  // Slip deficit: convergence the locked zone has not accommodated
  // (seismic coupling ~0.9); released by the rupture.
  if (phase === 'interseismic') {
    simState.lockedSlipDeficitMeters = simState.convergedMeters * 0.9;
    simState.strainEnergyFraction = Math.min(1, simState.convergedMeters / 2.4);
  } else if (phase === 'rupture') {
    const remaining = 1 - simState.ruptureProgress;
    simState.lockedSlipDeficitMeters = simState.convergedMeters * 0.9 * remaining;
    simState.strainEnergyFraction = remaining;
  } else {
    simState.lockedSlipDeficitMeters = 0;
    simState.strainEnergyFraction = 0;
  }
  simState.storedStrainVolume = simState.strainEnergyFraction;

  // Rupture front radius (km).
  if (phase === 'rupture') {
    simState.ruptureRadiusKm = simState.ruptureProgress * 520;
  } else if (phase === 'postseismic') {
    simState.ruptureRadiusKm = 520;
  } else {
    simState.ruptureRadiusKm = 0;
  }

  simState.tsunamiActive = phase !== 'interseismic';
}
