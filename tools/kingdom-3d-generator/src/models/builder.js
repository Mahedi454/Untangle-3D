import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Collects primitive parts (boxes, pyramids, cylinders...), bakes each part's transform into its geometry
 * and finally merges all parts that share a material into ONE mesh. A building therefore has only a handful
 * of meshes (one per material) no matter how many details it has, which keeps draw calls low on mobile.
 *
 * Units: 1 unit = 1 map tile. y is up, the ground is y = 0, the building is centred on x = z = 0.
 * The camera looks from +x +z, so the "front" faces are +z (right-front) and +x (left-front).
 */
export class ModelBuilder {
  constructor(name, materials) {
    this.name = name;
    this.materials = materials;
    /** @type {Map<string, THREE.BufferGeometry[]>} */
    this.parts = new Map();
  }

  /** Adds an already-built geometry (transform baked in). */
  addGeometry(materialKey, geometry, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0 } = {}) {
    let g = geometry;
    // every merged part must be indexed and carry position + normal + uv
    if (!g.index) g = mergeVertices(g);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1),
    );
    g.applyMatrix4(m);
    if (!this.parts.has(materialKey)) this.parts.set(materialKey, []);
    this.parts.get(materialKey).push(g);
    return this;
  }

  /** Box sitting on y (its bottom), centred on x/z. */
  box(mat, w, h, d, x, y, z, rotY = 0) {
    return this.addGeometry(mat, new THREE.BoxGeometry(w, h, d), { x, y: y + h / 2, z, ry: rotY });
  }

  /** Four-sided pyramid roof with flat faces; `side` is the base side length, base at y. */
  pyramid(mat, side, height, x, y, z) {
    const cone = new THREE.ConeGeometry(side / Math.SQRT2, height, 4, 1, true);
    cone.rotateY(Math.PI / 4);
    const flat = cone.toNonIndexed();
    flat.computeVertexNormals();
    return this.addGeometry(mat, flat, { x, y: y + height / 2, z });
  }

  /** Upright cylinder, bottom at y. */
  cylinder(mat, rTop, rBottom, h, x, y, z, segments = 10) {
    return this.addGeometry(mat, new THREE.CylinderGeometry(rTop, rBottom, h, segments), {
      x,
      y: y + h / 2,
      z,
    });
  }

  /** Flat disc facing +z (a clock face) or +x. */
  disc(mat, r, thickness, x, y, z, face = 'z', segments = 20) {
    const g = new THREE.CylinderGeometry(r, r, thickness, segments);
    g.rotateX(Math.PI / 2); // axis along z
    if (face === 'x') g.rotateY(Math.PI / 2);
    return this.addGeometry(mat, g, { x, y, z });
  }

  /** (Half) sphere used for domes. `sy` squashes it vertically. */
  dome(mat, r, sy, x, y, z, segments = 12) {
    const g = new THREE.SphereGeometry(r, segments, Math.max(6, segments / 2), 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(1, sy, 1);
    return this.addGeometry(mat, g, { x, y, z });
  }

  /** Faceted crystal (stretched octahedron) centred on y. */
  crystal(mat, w, h, x, y, z) {
    const g = new THREE.OctahedronGeometry(0.5, 0);
    g.scale(w, h, w);
    g.computeVertexNormals(); // OctahedronGeometry is already non-indexed, so this gives flat facets
    return this.addGeometry(mat, g, { x, y, z });
  }

  /** Thin square beam between two points (roof edges, rails). */
  beam(mat, ax, ay, az, bx, by, bz, thickness) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const len = a.distanceTo(b);
    const g = new THREE.BoxGeometry(thickness, thickness, len);
    const dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    g.applyQuaternion(q);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    return this.addGeometry(mat, g, { x: mid.x, y: mid.y, z: mid.z });
  }

  /** Full (or squashed) sphere sitting on y (its bottom). */
  sphere(mat, r, x, y, z, sy = 1, segments = 8) {
    const g = new THREE.SphereGeometry(r, segments, Math.max(4, segments / 2));
    g.scale(1, sy, 1);
    return this.addGeometry(mat, g, { x, y: y + r * sy, z });
  }

  /** Round cone (turret roof, topiary), bottom at y. */
  cone(mat, r, h, x, y, z, segments = 10) {
    return this.addGeometry(mat, new THREE.ConeGeometry(r, h, segments), { x, y: y + h / 2, z });
  }

  /** Ring lying flat (a floating halo) or standing (rx = PI / 2). */
  torus(mat, R, r, x, y, z, rx = Math.PI / 2, rz = 0) {
    return this.addGeometry(mat, new THREE.TorusGeometry(R, r, 5, 20), { x, y, z, rx, rz });
  }

  /** Box centred on (x, y, z) that can be tilted (awnings, blades, bridges). */
  boxR(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    return this.addGeometry(mat, new THREE.BoxGeometry(w, h, d), { x, y, z, rx, ry, rz });
  }

  /** A small pennant flag on a pole standing at (x, y, z). */
  flag(mat, x, y, z, height, scale = 1) {
    this.cylinder('dark', 0.012 * scale, 0.012 * scale, height, x, y, z, 6);
    return this.box(mat, 0.2 * scale, 0.1 * scale, 0.012 * scale, x + 0.1 * scale, y + height - 0.12 * scale, z);
  }

  /** @returns {THREE.Group} one mesh per material, named `<model>_<material>` */
  build() {
    const group = new THREE.Group();
    group.name = this.name;
    for (const [key, geos] of this.parts) {
      const merged = mergeGeometries(geos, false);
      if (!merged) throw new Error(`Could not merge geometry for ${this.name}/${key}`);
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.materials.get(key));
      mesh.name = `${this.name}_${key}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      for (const g of geos) g.dispose();
    }
    return group;
  }
}
