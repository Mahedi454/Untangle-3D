import { isLegacyType, legacyMesh } from './legacy3d';
import { MODEL_SIZE } from './modelMeta';

const cache = new Map<string, [number, number, number]>();

/** Bounding box size [x, y, z] in tiles of a building model (GLB or code-built), or null when there is none. */
export function modelSizeOf(type: string, level: number): [number, number, number] | null {
  const L = Math.min(10, Math.max(1, Math.floor(level)));
  const key = `${type}_lv${String(L).padStart(2, '0')}`;
  if (MODEL_SIZE[key]) return MODEL_SIZE[key];
  if (!isLegacyType(type)) return null;
  const hit = cache.get(key);
  if (hit) return hit;
  const mesh = legacyMesh(type, L, 0);
  if (!mesh) return null;
  let max = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < mesh.positions.length; i += 3) {
    minX = Math.min(minX, mesh.positions[i]);
    maxX = Math.max(maxX, mesh.positions[i]);
    max = Math.max(max, mesh.positions[i + 1]);
    minZ = Math.min(minZ, mesh.positions[i + 2]);
    maxZ = Math.max(maxZ, mesh.positions[i + 2]);
  }
  const size: [number, number, number] = [maxX - minX, max, maxZ - minZ];
  cache.set(key, size);
  return size;
}
