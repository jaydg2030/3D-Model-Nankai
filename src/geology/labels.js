// All geological / geographic annotations. Labels are anchored to their
// features and their visibility is driven by the shared phase state.

import * as THREE from 'three';
import { makeLabel } from '../scene/meshUtils.js';
import { simState, FAULT, T_INTERSEISMIC } from '../simulation/clock.js';
import { MODEL_EXTENT } from './model.js';
import { TRENCH_Z, COAST_Z } from './terrain.js';

const DIP = FAULT.dipDeg * Math.PI / 180;

export function buildLabels(scene) {
  const group = new THREE.Group();
  const items = [];

  function add(text, pos, cls = 'glabel', visibleIn = () => true) {
    const label = makeLabel(text, cls);
    label.position.copy(pos);
    label.visible = visibleIn({ ...simState, t: 0 });
    group.add(label);
    items.push({ label, visibleIn });
    return label;
  }

  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ── Always-visible geographic anchors ────────────────────────────────────
  add('Nankai Trough', v3(-70, -0.4, TRENCH_Z - 14), 'glabel');
  add('Philippine Sea Plate', v3(60, 0.6, TRENCH_Z - 45), 'glabel');
  add('Overriding plate (Amurian)', v3(70, 1.2, 48), 'glabel');
  add('Cape Muroto', v3(-62, 1.4, 10), 'glabel small');
  add('Kochi', v3(-15, 0.9, 30), 'glabel small');
  add('Kii Peninsula', v3(85, 1.4, 34), 'glabel small');

  // ── Fault-zone annotations ───────────────────────────────────────────────
  const lockedD = 10;
  add('Locked megathrust zone', v3(0, -Math.sin(DIP) * lockedD * 3 + 0.6, TRENCH_Z + Math.cos(DIP) * lockedD), 'glabel');
  const deepD = 34;
  add('Transition zone — gradual creep', v3(-90, -Math.sin(DIP) * deepD * 3 - 0.5, TRENCH_Z + Math.cos(DIP) * deepD), 'glabel small');

  // ── Cross-section structure labels (visible when camera is side-on) ─────
  add('Continental crust', v3(-105, -2.2, 55), 'glabel small');
  add('Mantle wedge', v3(-40, -Math.sin(DIP) * 30 * 3 + 2, TRENCH_Z + Math.cos(DIP) * 30), 'glabel small');
  add('Philippine Sea slab', v3(90, -Math.sin(DIP) * 60 * 3, TRENCH_Z + Math.cos(DIP) * 60), 'glabel small');
  add('Lithospheric mantle', v3(110, -8, 20), 'glabel small');
  add('Asthenosphere', v3(-110, -13, 0), 'glabel small');

  // ── Phase-conditional labels ─────────────────────────────────────────────
  add(
    'Stored Elastic Strain',
    v3(-40, -Math.sin(DIP) * 8 * 3 - 0.5, TRENCH_Z + Math.cos(DIP) * 8 + 2),
    'glabel strain',
    (s) => s.phase !== 'interseismic' || s.storedStrainVolume > 0.001
  );
  add(
    'Seafloor displacement → tsunami',
    v3(30, 1.2, TRENCH_Z - 8),
    'glabel tsunami',
    (s) => s.phase !== 'interseismic'
  );

  scene.add(group);

  function update() {
    for (const it of items) {
      it.label.visible = it.visibleIn(simState);
    }
  }

  return { group, update };
}
