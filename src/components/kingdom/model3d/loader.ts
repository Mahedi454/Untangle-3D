import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { parseGlb, type TriMesh } from './glb';
import { isLegacyType, legacyMesh } from './legacy3d';
import { MODEL_ASSETS } from './modelAssets';

/**
 * Loads the bundled GLB building models on demand (only the ones that are on screen) and keeps the
 * parsed meshes in memory. Until a model has loaded, the game keeps drawing the 2D art for it.
 */

export const modelKey = (type: string, level: number) =>
  `${type}_lv${String(Math.max(1, Math.min(10, Math.floor(level)))).padStart(2, '0')}`;

export const hasModel = (type: string, level: number) =>
  isLegacyType(type) || modelKey(type, level) in MODEL_ASSETS;

const meshes = new Map<string, TriMesh>();
const pending = new Map<string, Promise<void>>();
const failed = new Set<string>();
const listeners = new Set<() => void>();

const legacyCache = new Map<string, TriMesh | null>();

/** The parsed mesh of a building: GLB models once loaded, code-built types immediately. */
export function getMesh(type: string, level: number, links = 0): TriMesh | undefined {
  if (isLegacyType(type)) {
    const key = `${type}|${Math.floor(level)}|${links}`;
    if (!legacyCache.has(key)) legacyCache.set(key, legacyMesh(type, level, links));
    return legacyCache.get(key) ?? undefined;
  }
  return meshes.get(modelKey(type, level));
}

/** Reads a bundled asset: downloaded copies are local files (expo-file-system), dev-server ones come over http. */
async function readBytes(uri: string): Promise<ArrayBuffer> {
  if (uri.startsWith('file:')) return new File(uri).arrayBuffer();
  return (await fetch(uri)).arrayBuffer();
}

function load(key: string): Promise<void> {
  let p = pending.get(key);
  if (p) return p;
  p = (async () => {
    try {
      const asset = Asset.fromModule(MODEL_ASSETS[key]);
      if (!asset.localUri) await asset.downloadAsync();
      const data = await readBytes(asset.localUri ?? asset.uri);
      meshes.set(key, parseGlb(data));
    } catch (err) {
      console.warn(`[3D] could not load ${key}:`, err);
      failed.add(key); // the 2D art stays in place for this model
    } finally {
      pending.delete(key);
      listeners.forEach((l) => l());
    }
  })();
  pending.set(key, p);
  return p;
}

/** Starts loading what is needed and re-renders the caller whenever more models become ready. */
export function useBuildingModels(
  wanted: { type: string; level: number }[],
  enabled = true,
): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const l = () => setVersion((v) => v + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const signature = wanted.map((w) => modelKey(w.type, w.level)).join(',');
  useEffect(() => {
    if (!enabled) return;
    for (const key of new Set(signature.split(',').filter(Boolean))) {
      if (key in MODEL_ASSETS && !meshes.has(key) && !failed.has(key)) void load(key);
    }
  }, [signature, enabled]);
  return version;
}
