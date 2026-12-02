/**
 * Minimal binary glTF (GLB) reader for the kingdom building models. It understands exactly what the
 * generator in tools/kingdom-3d-generator writes (triangle meshes, node transforms, plain PBR
 * colours) and returns flat triangles with a colour per triangle. No native 3D library is needed.
 */

export interface TriMesh {
  /** x,y,z per vertex, three vertices per triangle, already in model space (1 unit = 1 tile, y up). */
  positions: Float32Array;
  /** r,g,b (0-255, sRGB) per triangle. */
  colors: Uint8Array;
  /** Extra glow (0-1) per triangle for emissive crystals. */
  glow: Float32Array;
  triangleCount: number;
}

interface Gltf {
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: {
    mesh?: number;
    children?: number[];
    matrix?: number[];
    translation?: number[];
    rotation?: number[];
    scale?: number[];
  }[];
  meshes?: {
    primitives: {
      attributes: { POSITION: number };
      indices?: number;
      material?: number;
      mode?: number;
    }[];
  }[];
  materials?: {
    pbrMetallicRoughness?: { baseColorFactor?: number[] };
    emissiveFactor?: number[];
  }[];
  accessors?: { bufferView?: number; byteOffset?: number; componentType: number; count: number }[];
  bufferViews?: { byteOffset?: number; byteLength: number; byteStride?: number }[];
}

type Mat = number[]; // column-major 4x4

const IDENTITY: Mat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function multiply(a: Mat, b: Mat): Mat {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = s;
    }
  }
  return out;
}

function compose(t: number[], q: number[], s: number[]): Mat {
  const [x, y, z, w] = q;
  const xx = x * x;
  const yy = y * y;
  const zz = z * z;
  const xy = x * y;
  const xz = x * z;
  const yz = y * z;
  const wx = w * x;
  const wy = w * y;
  const wz = w * z;
  return [
    (1 - 2 * (yy + zz)) * s[0],
    2 * (xy + wz) * s[0],
    2 * (xz - wy) * s[0],
    0,
    2 * (xy - wz) * s[1],
    (1 - 2 * (xx + zz)) * s[1],
    2 * (yz + wx) * s[1],
    0,
    2 * (xz + wy) * s[2],
    2 * (yz - wx) * s[2],
    (1 - 2 * (xx + yy)) * s[2],
    0,
    t[0],
    t[1],
    t[2],
    1,
  ];
}

/** glTF stores linear colours; the screen wants sRGB. */
function toSrgb255(v: number): number {
  const c = Math.min(1, Math.max(0, v));
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

const COMPONENT_BYTES: Record<number, number> = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };

export function parseGlb(data: ArrayBuffer): TriMesh {
  const view = new DataView(data);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Not a GLB file');
  if (view.getUint32(4, true) !== 2) throw new Error('Unsupported glTF version');
  const total = Math.min(view.getUint32(8, true), data.byteLength);

  let json: Gltf | null = null;
  let binOffset = -1;
  let offset = 12;
  while (offset + 8 <= total) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (type === 0x4e4f534a) {
      let text = '';
      const bytes = new Uint8Array(data, start, length);
      for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
      json = JSON.parse(text) as Gltf;
    } else if (type === 0x004e4942 && binOffset < 0) {
      binOffset = start;
    }
    offset = start + length;
  }
  if (!json || binOffset < 0) throw new Error('GLB has no JSON or binary chunk');

  const gltf = json;
  const accessors = gltf.accessors ?? [];
  const views = gltf.bufferViews ?? [];

  const readAccessor = (index: number, components: number): number[] => {
    const acc = accessors[index];
    const bv = views[acc.bufferView ?? 0];
    const bytes = COMPONENT_BYTES[acc.componentType];
    const stride = bv.byteStride ?? bytes * components;
    const base = binOffset + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const out = new Array<number>(acc.count * components);
    for (let i = 0; i < acc.count; i++) {
      for (let c = 0; c < components; c++) {
        const p = base + i * stride + c * bytes;
        let v: number;
        switch (acc.componentType) {
          case 5121:
            v = view.getUint8(p);
            break;
          case 5123:
            v = view.getUint16(p, true);
            break;
          case 5125:
            v = view.getUint32(p, true);
            break;
          default:
            v = view.getFloat32(p, true);
        }
        out[i * components + c] = v;
      }
    }
    return out;
  };

  const pos: number[] = [];
  const col: number[] = [];
  const glow: number[] = [];

  const visit = (nodeIndex: number, parent: Mat) => {
    const node = gltf.nodes?.[nodeIndex];
    if (!node) return;
    const local = node.matrix
      ? node.matrix
      : compose(
          node.translation ?? [0, 0, 0],
          node.rotation ?? [0, 0, 0, 1],
          node.scale ?? [1, 1, 1],
        );
    const m = multiply(parent, local);
    if (node.mesh !== undefined) {
      for (const prim of gltf.meshes?.[node.mesh]?.primitives ?? []) {
        if (prim.mode !== undefined && prim.mode !== 4) continue;
        const p = readAccessor(prim.attributes.POSITION, 3);
        const idx = prim.indices !== undefined ? readAccessor(prim.indices, 1) : null;
        const material = prim.material !== undefined ? gltf.materials?.[prim.material] : undefined;
        const base = material?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
        const emissive = material?.emissiveFactor ?? [0, 0, 0];
        const rgb = [toSrgb255(base[0]), toSrgb255(base[1]), toSrgb255(base[2])];
        const g = Math.max(emissive[0], emissive[1], emissive[2]);
        const count = idx ? idx.length : p.length / 3;
        for (let t = 0; t + 2 < count; t += 3) {
          for (let k = 0; k < 3; k++) {
            const vi = idx ? idx[t + k] : t + k;
            const x = p[vi * 3];
            const y = p[vi * 3 + 1];
            const z = p[vi * 3 + 2];
            pos.push(
              m[0] * x + m[4] * y + m[8] * z + m[12],
              m[1] * x + m[5] * y + m[9] * z + m[13],
              m[2] * x + m[6] * y + m[10] * z + m[14],
            );
          }
          col.push(rgb[0], rgb[1], rgb[2]);
          glow.push(g);
        }
      }
    }
    for (const child of node.children ?? []) visit(child, m);
  };

  const roots = gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? [];
  for (const root of roots) visit(root, IDENTITY);
  if (pos.length === 0) throw new Error('GLB contains no triangles');

  return {
    positions: Float32Array.from(pos),
    colors: Uint8Array.from(col),
    glow: Float32Array.from(glow),
    triangleCount: pos.length / 9,
  };
}
