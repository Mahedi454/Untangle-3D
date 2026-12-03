import { Skia, VertexMode, type SkVertices } from '@shopify/react-native-skia';
import type { Projected } from './project';

/** Turns projected, lit triangles into a Skia vertex mesh (one flat colour per triangle). */
export function toSkiaVertices(p: Projected, ox = 0, oy = 0): SkVertices | null {
  const count = p.triangleCount * 3;
  if (count === 0) return null;
  const positions = new Array<{ x: number; y: number }>(count);
  const colors = new Array<Float32Array>(count);
  for (let i = 0; i < count; i++) {
    positions[i] = { x: p.points[i * 2] + ox, y: p.points[i * 2 + 1] + oy };
    const t = Math.floor(i / 3) * 3;
    colors[i] = Float32Array.of(p.colors[t] / 255, p.colors[t + 1] / 255, p.colors[t + 2] / 255, 1);
  }
  return Skia.MakeVertices(VertexMode.Triangles, positions, null, colors, null);
}
