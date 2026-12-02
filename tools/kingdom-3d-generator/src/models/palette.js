import * as THREE from 'three';

/**
 * UNTANGLE 3D kingdom palette (same hex values as docs/KINGDOM_ART_BIBLE.md and artKit.tsx).
 * Every model draws its materials from one shared library, so a material is created once and reused by
 * every mesh that needs it (and exported once per GLB).
 */
export const PALETTE = {
  grass: '#70C94B',
  forest: '#245B35',
  royalBlue: '#2878E5',
  skyBlue: '#36B8FF',
  gold: '#FFC857',
  royalPurple: '#6C4BFF',
  stone: '#929BA9',
  wood: '#98613B',
  warmWhite: '#F5F1E8',
  crystal: '#83E9FF',
};

/** name -> material options. Cheap PBR (no textures, no transparency) so it is light on mobile GPUs. */
const DEFINITIONS = {
  wood: { color: PALETTE.wood, roughness: 0.9 },
  woodLight: { color: '#B07A3F', roughness: 0.9 },
  woodDark: { color: '#7A4A2A', roughness: 0.9 },
  thatch: { color: '#C9A25A', roughness: 1 },
  stone: { color: PALETTE.stone, roughness: 0.92 },
  stoneLight: { color: '#B9C1D1', roughness: 0.9 },
  warmWhite: { color: PALETTE.warmWhite, roughness: 0.85 },
  white: { color: '#FFFFFF', roughness: 0.8 },
  royalBlue: { color: PALETTE.royalBlue, roughness: 0.6 },
  purple: { color: PALETTE.royalPurple, roughness: 0.7 },
  glass: { color: PALETTE.skyBlue, roughness: 0.25, metalness: 0.1 },
  door: { color: '#4A2F18', roughness: 0.95 },
  dark: { color: '#2B2A3A', roughness: 0.9 },
  gold: { color: PALETTE.gold, roughness: 0.38, metalness: 0.35 },
  stoneDark: { color: '#7E8797', roughness: 0.92 },
  rock: { color: '#9A7B5A', roughness: 1 },
  rockGrey: { color: '#8A8F9A', roughness: 1 },
  rockWarm: { color: '#8F8A82', roughness: 1 },
  rockGold: { color: '#C9AE6A', roughness: 0.9 },
  leaf: { color: '#3E9B3A', roughness: 1 },
  leafDark: { color: '#2F7D3A', roughness: 1 },
  lawn: { color: '#6CC24E', roughness: 1 },
  sand: { color: '#E8DFC8', roughness: 1 },
  paving: { color: '#E4D5A2', roughness: 0.95 },
  red: { color: '#E8563F', roughness: 0.7 },
  redRoof: { color: '#B5523B', roughness: 0.8 },
  orange: { color: '#D9603B', roughness: 0.75 },
  teal: { color: '#2FA39A', roughness: 0.75 },
  green: { color: '#3FB27F', roughness: 0.75 },
  peach: { color: '#F6C7A2', roughness: 0.9 },
  mint: { color: '#BFE8C8', roughness: 0.9 },
  cream: { color: '#EADFC8', roughness: 0.9 },
  pink: { color: '#FF6B9A', roughness: 0.7 },
  yellow: { color: '#FFC857', roughness: 0.7 },
  violet: { color: '#B58CFF', roughness: 0.6 },
  water: { color: '#4DB8FF', roughness: 0.15, metalness: 0.05 },
  steel: { color: '#A5AEC2', roughness: 0.45, metalness: 0.5 },
  slab: { color: '#4B5160', roughness: 0.85 },
  hedge: { color: '#2F7D3A', roughness: 1 },
  crystalBlue: { color: '#3FA9FF', roughness: 0.15, emissive: '#3FA9FF', emissiveIntensity: 0.45 },
  crystalPurple: { color: '#8E5CFF', roughness: 0.15, emissive: '#8E5CFF', emissiveIntensity: 0.45 },
  crystalPink: { color: '#FF7BC8', roughness: 0.15, emissive: '#FF7BC8', emissiveIntensity: 0.45 },
  crystal: {
    color: PALETTE.crystal,
    roughness: 0.15,
    metalness: 0.1,
    emissive: PALETTE.crystal,
    emissiveIntensity: 0.55,
  },
};

/** Creates (once) and returns the shared materials. */
export function createMaterialLibrary() {
  const cache = new Map();
  return {
    /** @returns {THREE.MeshStandardMaterial} */
    get(key) {
      if (!cache.has(key)) {
        const def = DEFINITIONS[key];
        if (!def) throw new Error(`Unknown material "${key}"`);
        const mat = new THREE.MeshStandardMaterial({ metalness: 0, ...def });
        mat.name = `kingdom_${key}`;
        cache.set(key, mat);
      }
      return cache.get(key);
    },
    all() {
      return [...cache.values()];
    },
  };
}
