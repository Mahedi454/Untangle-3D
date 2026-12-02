import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/**
 * Exports an object as a binary GLB using the official three.js GLTFExporter (`binary: true`).
 * Preview-only state (wireframe) is switched off for the export and restored afterwards.
 * @returns {Promise<ArrayBuffer>}
 */
export async function groupToGlb(object) {
  const wireframed = [];
  object.traverse((o) => {
    if (o.isMesh && o.material.wireframe) {
      wireframed.push(o.material);
      o.material.wireframe = false;
    }
  });
  try {
    const exporter = new GLTFExporter();
    const result = await exporter.parseAsync(object, { binary: true, onlyVisible: true, trs: false });
    if (!(result instanceof ArrayBuffer)) throw new Error('GLTFExporter did not return a binary GLB');
    return result;
  } finally {
    for (const m of wireframed) m.wireframe = true;
  }
}

/** Geometry statistics measured from the real objects (not estimated). */
export function measure(object) {
  let vertices = 0;
  let triangles = 0;
  let meshes = 0;
  const materials = new Set();
  const box = new THREE.Box3().setFromObject(object);
  object.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const pos = o.geometry.getAttribute('position');
    vertices += pos.count;
    triangles += o.geometry.index ? o.geometry.index.count / 3 : pos.count / 3;
    materials.add(o.material.uuid);
  });
  const size = box.getSize(new THREE.Vector3());
  return {
    meshes,
    materials: materials.size,
    vertices,
    triangles,
    size: { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3) },
  };
}
