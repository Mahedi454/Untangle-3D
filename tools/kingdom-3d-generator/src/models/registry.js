import * as THREE from 'three';
import { buildBuildersHut } from './buildersHut.js';
import { buildFountain } from './fountain.js';
import { buildLibrary } from './library.js';
import { buildMarket } from './market.js';
import { buildCoinMine, buildCoinStorage, buildGemMine } from './mines.js';
import { buildModernHouse } from './modernHouse.js';
import { createMaterialLibrary } from './palette.js';
import { buildPuzzleTower } from './puzzleTower.js';
import { buildRoyalCastle } from './royalCastle.js';
import { buildRoyalGarden } from './royalGarden.js';
import { buildRoyalMansion } from './royalMansion.js';
import { buildSmallHouse } from './smallHouse.js';
import { buildTownHall } from './townHall.js';
import { buildWindmill } from './windmill.js';

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ref = (id) => (level) => `assets/kingdom/references/${id}_lv${String(level).padStart(2, '0')}.png`;

/**
 * Every model the generator knows: all 15 kingdom buildings with all 10 levels = 150 models. Footprints match the
 * game (Modern House, Fountain, Builder Hut and Puzzle Tower are 1x1, the Royal Castle is 3x3).
 */
export const MODELS = [
  { id: 'town_hall', name: 'Town Hall', footprint: 2, levels: ALL, build: buildTownHall, reference: ref('town_hall') },
  { id: 'builders_hut', name: "Builder's Hut", footprint: 1, levels: ALL, build: buildBuildersHut, reference: ref('builders_hut') },
  { id: 'coin_mine', name: 'Coin Mine', footprint: 2, levels: ALL, build: buildCoinMine, reference: ref('coin_mine') },
  { id: 'coin_storage', name: 'Coin Storage', footprint: 2, levels: ALL, build: buildCoinStorage, reference: ref('coin_storage') },
  { id: 'gem_mine', name: 'Gem Mine', footprint: 2, levels: ALL, build: buildGemMine, reference: ref('gem_mine') },
  { id: 'small_house', name: 'Small House', footprint: 1, levels: ALL, build: buildSmallHouse, reference: ref('small_house') },
  { id: 'modern_house', name: 'Modern House', footprint: 1, levels: ALL, build: buildModernHouse, reference: ref('modern_house') },
  { id: 'royal_mansion', name: 'Royal Mansion', footprint: 2, levels: ALL, build: buildRoyalMansion, reference: ref('royal_mansion') },
  { id: 'royal_garden', name: 'Royal Garden', footprint: 2, levels: ALL, build: buildRoyalGarden, reference: ref('royal_garden') },
  { id: 'fountain', name: 'Fountain', footprint: 1, levels: ALL, build: buildFountain, reference: ref('fountain') },
  { id: 'windmill', name: 'Windmill', footprint: 2, levels: ALL, build: buildWindmill, reference: ref('windmill') },
  { id: 'market', name: 'Market', footprint: 2, levels: ALL, build: buildMarket, reference: ref('market') },
  { id: 'library', name: 'Library', footprint: 2, levels: ALL, build: buildLibrary, reference: ref('library') },
  { id: 'puzzle_tower', name: 'Puzzle Tower', footprint: 1, levels: ALL, build: buildPuzzleTower, reference: ref('puzzle_tower') },
  { id: 'royal_castle', name: 'Royal Castle', footprint: 3, levels: ALL, build: buildRoyalCastle, reference: ref('royal_castle') },
];

export const modelFileName = (id, level) => `${id}_lv${String(level).padStart(2, '0')}.glb`;

export function findModel(id) {
  const m = MODELS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown model "${id}"`);
  return m;
}

/**
 * Normalises a model so every building follows the same rules: its ground footprint is centred on the
 * origin, it rests exactly on y = 0 and it never extends beyond its tile footprint (it is scaled down
 * uniformly if it would).
 */
export function normalizeModel(group, footprint) {
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const k = Math.min(1, footprint / Math.max(size.x, size.z));
  group.scale.setScalar(k);
  group.updateMatrixWorld(true);
  box.setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  group.position.set(-c.x, -box.min.y, -c.z);
  group.updateMatrixWorld(true);
  return { scale: k };
}

/** Builds one model with a fresh material library. */
export function buildModel(id, level) {
  const model = findModel(id);
  const materials = createMaterialLibrary();
  const group = model.build(level, materials);
  normalizeModel(group, model.footprint);
  return { group, materials, model };
}

/** Every (model, level) pair that exists. */
export function allEntries() {
  return MODELS.flatMap((m) => m.levels.map((level) => ({ id: m.id, level, file: modelFileName(m.id, level) })));
}
