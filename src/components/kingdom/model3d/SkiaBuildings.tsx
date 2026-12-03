import {
  AlphaType,
  Canvas,
  ColorType,
  FilterMode,
  MipmapMode,
  PaintStyle,
  Picture,
  Skia,
  type SkPicture,
  type SkImage,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { getMesh, modelKey } from './loader';
import { rasterizeMesh, type Sprite } from './raster';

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
  /** Wall pieces: which sides touch another wall (1 N, 2 E, 4 S, 8 W). */
  links?: number;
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

/** Image pixels per world pixel of the rendered building images (sharp when the map is scaled down). */
const SPRITE_PX = 2;
/** Linked wall pieces would stack into a dark band, so they cast no separate shadow. */
const NO_SHADOW = new Set(['wall', 'gate', 'guard_tower', 'lamp_post', 'bridge', 'garden']);

interface Rendered {
  image: SkImage;
  sprite: Sprite;
}
const spriteCache = new Map<string, Rendered>();

/** Renders a model into an image with a depth buffer (see raster.ts); cached per model, view and mirror. */
function spriteFor(
  type: string,
  level: number,
  rotation: number,
  flip: boolean,
  tileW: number,
  links: number,
): Rendered | null {
  const key = `${modelKey(type, level)}|${links}|${rotation}|${flip ? 1 : 0}|${tileW}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const mesh = getMesh(type, level, links);
  if (!mesh) return null;
  const sprite = rasterizeMesh(mesh, rotation, flip, tileW, SPRITE_PX);
  const image = Skia.Image.MakeImage(
    {
      width: sprite.width,
      height: sprite.height,
      alphaType: AlphaType.Premul,
      colorType: ColorType.RGBA_8888,
    },
    Skia.Data.fromBytes(sprite.pixels),
    sprite.width * 4,
  );
  if (!image) return null;
  const rendered = { image, sprite };
  spriteCache.set(key, rendered);
  return rendered;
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
  const imagePaint = Skia.Paint();

  // all ground shadows first, so a shadow never lands on top of a neighbouring building
  for (const it of items) {
    if (!getMesh(it.type, it.level, it.links ?? 0) || NO_SHADOW.has(it.type)) continue;
    const half = (tileW * it.w) / 2;
    fill.setColor(Skia.Color(`rgba(0,0,0,${(0.2 * it.alpha).toFixed(3)})`));
    canvas.drawOval(
      Skia.XYWHRect(
        it.cx - half * 0.62 + tileW * 0.04,
        it.cy - half * 0.17,
        half * 1.24,
        half * 0.5,
      ),
      fill,
    );
  }

  for (const it of items) {
    const rendered = spriteFor(it.type, it.level, rotation, it.flip, tileW, it.links ?? 0);
    if (!rendered) continue;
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
    const { image, sprite } = rendered;
    canvas.drawImageRectOptions(
      image,
      Skia.XYWHRect(0, 0, sprite.width, sprite.height),
      Skia.XYWHRect(
        -sprite.originX / sprite.pxPerUnit,
        -sprite.originY / sprite.pxPerUnit,
        sprite.width / sprite.pxPerUnit,
        sprite.height / sprite.pxPerUnit,
      ),
      FilterMode.Linear,
      MipmapMode.Linear,
      imagePaint,
    );
    if (it.alpha < 1) canvas.restore();
    canvas.restore();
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
