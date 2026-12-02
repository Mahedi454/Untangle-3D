import {
  BlendMode,
  Canvas,
  PaintStyle,
  Picture,
  Skia,
  type SkPicture,
  type SkVertices,
  VertexMode,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { getMesh, modelKey } from './loader';
import { projectMesh } from './project';

/**
 * Draws the real 3D building models (GLB) in the village. Each model is projected into the fixed
 * isometric view, depth-sorted and drawn as lit triangles with Skia. All buildings share one
 * canvas that sits between the ground and the interactive overlay.
 */

export interface BuildingItem {
  uid: string;
  type: string;
  level: number;
  flip: boolean;
  /** Ground centre of the footprint in world pixels. */
  cx: number;
  cy: number;
  /** Footprint in tiles (width). */
  w: number;
  alpha: number;
  selected: boolean;
  /** Placement preview: green ring instead of a shadow-only base. */
  ghost?: boolean;
}

interface Props {
  items: BuildingItem[];
  rotation: number;
  width: number;
  height: number;
  tileW: number;
  /** Changes whenever more models finished loading. */
  version: number;
}

const vertexCache = new Map<string, SkVertices>();

function verticesFor(
  type: string,
  level: number,
  rotation: number,
  flip: boolean,
  tileW: number,
): SkVertices | null {
  const key = `${modelKey(type, level)}|${rotation}|${flip ? 1 : 0}|${tileW}`;
  const hit = vertexCache.get(key);
  if (hit) return hit;
  const mesh = getMesh(type, level);
  if (!mesh) return null;
  const p = projectMesh(mesh, rotation, flip, tileW);
  const count = p.triangleCount * 3;
  const positions = new Array<{ x: number; y: number }>(count);
  const colors = new Array<Float32Array>(count);
  for (let i = 0; i < count; i++) {
    positions[i] = { x: p.points[i * 2], y: p.points[i * 2 + 1] };
    const t = Math.floor(i / 3) * 3;
    colors[i] = Float32Array.of(p.colors[t] / 255, p.colors[t + 1] / 255, p.colors[t + 2] / 255, 1);
  }
  const verts = Skia.MakeVertices(VertexMode.Triangles, positions, null, colors, null);
  vertexCache.set(key, verts);
  return verts;
}

export function recordBuildings(
  items: BuildingItem[],
  rotation: number,
  tileW: number,
  width: number,
  height: number,
): SkPicture {
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, width, height));
  const fill = Skia.Paint();
  fill.setAntiAlias(true);
  const stroke = Skia.Paint();
  stroke.setAntiAlias(true);
  stroke.setStyle(PaintStyle.Stroke);
  const vertexPaint = Skia.Paint();

  for (const it of items) {
    const verts = verticesFor(it.type, it.level, rotation, it.flip, tileW);
    if (!verts) continue;
    canvas.save();
    canvas.translate(it.cx, it.cy);
    if (it.alpha < 1) {
      const layer = Skia.Paint();
      layer.setAlphaf(it.alpha);
      canvas.saveLayer(layer);
    }
    const half = (tileW * it.w) / 2;
    if (it.selected || it.ghost) {
      const ring = Skia.PathBuilder.Make();
      ring.moveTo(0, -half / 2);
      ring.lineTo(half, 0);
      ring.lineTo(0, half / 2);
      ring.lineTo(-half, 0);
      ring.close();
      fill.setColor(Skia.Color(it.ghost ? 'rgba(80,230,140,0.4)' : 'rgba(255,200,87,0.28)'));
      canvas.drawPath(ring.build(), fill);
      stroke.setColor(Skia.Color(it.ghost ? '#5BE08C' : '#FFC857'));
      stroke.setStrokeWidth(3);
      canvas.drawPath(ring.build(), stroke);
    }
    fill.setColor(Skia.Color('rgba(0,0,0,0.25)'));
    canvas.drawOval(
      Skia.XYWHRect(-half * 0.8 + tileW * 0.03, tileW * 0.05 - half * 0.2, half * 1.6, half * 0.8),
      fill,
    );
    canvas.drawVertices(verts, BlendMode.Dst, vertexPaint);
    canvas.restore();
    if (it.alpha < 1) canvas.restore();
  }
  return recorder.finishRecordingAsPicture();
}

export const SkiaBuildings = memo(function SkiaBuildings({
  items,
  rotation,
  width,
  height,
  tileW,
  version,
}: Props) {
  const picture = useMemo(
    () => recordBuildings(items, rotation, tileW, width, height),
    // `version` re-records when another model finishes loading
    [items, rotation, tileW, width, height, version],
  );
  return (
    <Canvas style={{ width, height, position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
});
