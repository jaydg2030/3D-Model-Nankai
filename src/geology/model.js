// Shared geological model-space conventions (see GEOMODEL.md).
// 1 scene unit (mu) = 4 km. Scene frame:
//   +X = along strike (NE, parallel to the Nankai Trough)
//   +Y = up
//   +Z = landward (NW, trench-perpendicular); the trench sits at z = -45.
// Vertical exaggeration of static relief is x3 and is disclosed in the UI.
// Displacement amplification (interseismic x2000, coseismic x1200) is
// disclosed in the UI and applied in displacementToScene().

export const MU_PER_KM = 0.25;
export const KM_PER_MU = 4;
export const M_TO_MU = 0.00025; // 1 meter in scene units

// Summary of the geological setting (used for labels / documentation).
export const GEOLOGY_INFO = {
  subductingPlate: 'Philippine Sea Plate',
  overridingPlate: 'Amurian / Eurasian plate (SW Japan)',
  trench: 'Nankai Trough',
  earthquake: '1946 Showa Nankai (M ~8.0)',
  convergenceRateCmPerYear: 5.5,
  verticalExaggeration: 3,
};

export const MODEL_EXTENT = {
  xMin: -130, xMax: 130,  // along strike
  zMin: -115, zMax: 75,   // trench-perpendicular (offshore -> onshore)
};
