// Mesh building helpers shared by the geology modules. Grid meshes are
// built directly in world coordinates; the reference (undeformed) vertex
// positions are stored on the mesh and every deformation is recomputed
// from that reference each frame.

import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// Rectangular surface grid in the XZ plane. Vertex order: j-major rows
// (z from z0 to z1), i within row (x from x0 to x1). Normals point up.
export function makeSurfaceGrid(x0, x1, z0, z1, nx, nz, material) {
  const count = nx * nz;
  const positions = new Float32Array(count * 3);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 3;
      positions[k] = x0 + (i * (x1 - x0)) / (nx - 1);
      positions[k + 1] = 0;
      positions[k + 2] = z0 + (j * (z1 - z0)) / (nz - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  setGridIndices(geo, nx, nz);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.reference = Float32Array.from(positions);
  return mesh;
}

// Parametric grid: fn(u, v, index) returns {x, y, z} for u, v in [0, 1].
export function makeParamGrid(nx, nz, fn, material) {
  const count = nx * nz;
  const positions = new Float32Array(count * 3);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const p = fn(i / (nx - 1), j / (nz - 1), j * nx + i);
      const k = (j * nx + i) * 3;
      positions[k] = p.x;
      positions[k + 1] = p.y;
      positions[k + 2] = p.z;
    }
  }
  const geo = new THREE.BufferGeometry();
  setGridIndices(geo, nx, nz);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.reference = Float32Array.from(positions);
  return mesh;
}

function setGridIndices(geo, nx, nz) {
  const indices = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  geo.setIndex(indices);
}

// Write a deformation into a grid mesh given a per-vertex callback over the
// stored reference positions. fn(x, y, z, i) returns {x, y, z} in world coords.
export function applyDeformation(mesh, fn) {
  const pos = mesh.geometry.attributes.position;
  const ref = mesh.userData.reference;
  for (let i = 0; i < pos.count; i++) {
    const d = fn(ref[i * 3], ref[i * 3 + 1], ref[i * 3 + 2], i);
    pos.setXYZ(i, d.x, d.y, d.z);
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

export function makeLabel(text, className = 'glabel') {
  const div = document.createElement('div');
  div.className = className;
  div.textContent = text;
  return new CSS2DObject(div);
}
