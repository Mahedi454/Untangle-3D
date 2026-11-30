import type { BuildingType } from './buildings';

/**
 * The art-directed kingdom catalogue: 15 peaceful buildings x 10 upgrade levels = 150 visual
 * references. `gameType` is the building id used by the game engine once the building exists there;
 * `null` means the building is catalogued and specified but not implemented yet.
 */
export interface CatalogBuilding {
  /** Stable catalogue id; also the reference file prefix (town_hall_lv01.png ...). */
  id: string;
  name: string;
  footprint: { w: number; h: number };
  gameType: BuildingType | null;
  /** What changes at each of the 10 levels (index 0 = level 1). */
  levels: [string, string, string, string, string, string, string, string, string, string];
}

export const CATALOG: CatalogBuilding[] = [
  {
    id: 'town_hall',
    name: 'Town Hall',
    footprint: { w: 2, h: 2 },
    gameType: 'town_hall',
    levels: [
      'Wooden hut',
      'Larger hut with stone base',
      'Blue-roofed town office',
      'Stone town hall',
      'Central tower',
      'Blue and gold roof',
      'Royal side towers',
      'Clock and balconies',
      'Palace-style town hall',
      'Legendary golden town hall with crystal crown',
    ],
  },
  {
    id: 'builders_hut',
    name: "Builder's Hut",
    footprint: { w: 1, h: 1 },
    gameType: 'builders_hut',
    levels: [
      'Wooden hut',
      'Chimney',
      'Tool rack',
      'Stone workshop',
      'Storage shed',
      'Mechanical equipment',
      'Two chimneys',
      'Crane',
      'Master workshop',
      'Royal construction headquarters',
    ],
  },
  {
    id: 'coin_mine',
    name: 'Coin Mine',
    footprint: { w: 2, h: 2 },
    gameType: 'coin_mine',
    levels: [
      'Wooden mine entrance',
      'Mining cart',
      'Stone entrance',
      'Reinforced beams',
      'Gold decorations',
      'Mechanical extractor',
      'Conveyor system',
      'Advanced mining complex',
      'Royal gold facility',
      'Glowing legendary gold mine',
    ],
  },
  {
    id: 'coin_storage',
    name: 'Coin Storage',
    footprint: { w: 2, h: 2 },
    gameType: 'coin_storage',
    levels: [
      'Wooden coin shed',
      'Coin emblem',
      'Stone storage',
      'Metal vault door',
      'Golden roof',
      'Large treasury with columns',
      'Royal vault',
      'Multiple storage chambers',
      'Palace treasury',
      'Legendary golden vault',
    ],
  },
  {
    id: 'gem_mine',
    name: 'Gem Mine',
    footprint: { w: 2, h: 2 },
    gameType: 'gem_mine',
    levels: [
      'Small crystal cave',
      'Blue crystals',
      'Purple crystals',
      'Crystal extraction station',
      'Colorful crystal workshop',
      'Advanced extraction machinery',
      'Giant crystal pillars',
      'Glowing crystal complex',
      'Grand gem sanctuary',
      'Floating legendary crystals',
    ],
  },
  {
    id: 'small_house',
    name: 'Small House',
    footprint: { w: 1, h: 1 },
    gameType: 'small_house',
    levels: [
      'Tiny cottage',
      'Chimney',
      'Colorful roof',
      'Stone and wood',
      'Balcony',
      'Two floors',
      'Decorative garden',
      'Elegant cottage',
      'Luxury residence',
      'Grand fantasy residence',
    ],
  },
  {
    id: 'modern_house',
    name: 'Modern House',
    footprint: { w: 1, h: 1 },
    gameType: 'modern_house',
    levels: [
      'Small modern home',
      'Large windows',
      'Balcony',
      'Two floors',
      'Garage',
      'Luxury villa',
      'Mansion with pool',
      'Rooftop villa',
      'Grand mansion',
      'Legendary landscaped luxury villa',
    ],
  },
  {
    id: 'royal_mansion',
    name: 'Royal Mansion',
    footprint: { w: 2, h: 2 },
    gameType: 'royal_mansion',
    levels: [
      'Small manor',
      'Decorated roof',
      'Stone residence',
      'Side tower',
      'Balcony',
      'Twin towers',
      'Courtyard',
      'Gold decorations',
      'Magnificent mansion',
      'Legendary royal residence',
    ],
  },
  {
    id: 'royal_garden',
    name: 'Royal Garden',
    footprint: { w: 2, h: 2 },
    gameType: 'royal_garden',
    levels: [
      'Grass garden',
      'Flowers',
      'Stone paths',
      'Benches',
      'Flower beds',
      'Symmetrical garden',
      'Decorative hedges',
      'Statues',
      'Botanical garden',
      'Elaborate royal garden',
    ],
  },
  {
    id: 'fountain',
    name: 'Fountain',
    footprint: { w: 1, h: 1 },
    gameType: 'fountain',
    levels: [
      'Stone fountain',
      'Round fountain',
      'Blue water',
      'Two tiers',
      'Statue',
      'Three tiers',
      'Golden details',
      'Large sculptural fountain',
      'Grand palace fountain',
      'Magical crystal centerpiece',
    ],
  },
  {
    id: 'windmill',
    name: 'Windmill',
    footprint: { w: 2, h: 2 },
    gameType: 'windmill',
    levels: [
      'Wooden windmill',
      'Larger blades',
      'Stone base',
      'Colored roof',
      'Storage area',
      'Two stories',
      'Decorative blades',
      'Large complex',
      'Royal details',
      'Legendary ornate windmill',
    ],
  },
  {
    id: 'market',
    name: 'Market',
    footprint: { w: 2, h: 2 },
    gameType: 'market',
    levels: [
      'Wooden stall',
      'Colorful canopy',
      'Two stalls',
      'Stone market',
      'Multiple shops',
      'Covered marketplace',
      'Central plaza',
      'Merchant district',
      'Royal trading market',
      'Grand market square',
    ],
  },
  {
    id: 'library',
    name: 'Library',
    footprint: { w: 2, h: 2 },
    gameType: 'library',
    levels: [
      'Wooden reading house',
      'Bookshelves',
      'Stone library',
      'Upper floor',
      'Clock',
      'Columns',
      'Grand entrance',
      'Royal towers',
      'Glass dome',
      'Magical glowing crystal dome',
    ],
  },
  {
    id: 'puzzle_tower',
    name: 'Puzzle Tower',
    footprint: { w: 1, h: 1 },
    gameType: 'puzzle_tower',
    levels: [
      'Wooden tower',
      'Stone base',
      'Puzzle symbols',
      'Clock',
      'Glowing puzzle centerpiece',
      'Multiple floors',
      'Floating geometric shapes',
      'Royal crystal details',
      'Grand magical tower',
      'Legendary tower with floating rings and glowing crystal',
    ],
  },
  {
    id: 'royal_castle',
    name: 'Royal Castle',
    footprint: { w: 3, h: 3 },
    gameType: 'royal_castle',
    levels: [
      'Small stone keep',
      'One tower',
      'Two towers',
      'Blue roofs',
      'Central courtyard',
      'Four towers',
      'Decorative bridges',
      'Gold details',
      'Magnificent castle',
      'Legendary castle with crystal spires and royal banners',
    ],
  },
];

export const CATALOG_LEVELS = 10;

/** File name of one reference image: town_hall + level 3 -> town_hall_lv03.png */
export function referenceFile(id: string, level: number): string {
  return `${id}_lv${String(level).padStart(2, '0')}.png`;
}

/** Catalogue entry for a game building type, if it has one. */
export function catalogFor(type: BuildingType): CatalogBuilding | undefined {
  return CATALOG.find((c) => c.gameType === type);
}
