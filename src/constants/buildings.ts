export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type BuildingType =
  | 'small_house'
  | 'modern_house'
  | 'castle'
  | 'puzzle_tower'
  | 'coin_factory'
  | 'crystal_tower'
  | 'garden'
  | 'fountain'
  | 'bridge'
  | 'royal_palace'
  | 'town_hall'
  | 'lamp_post'
  | 'statue'
  | 'wall'
  | 'gate'
  | 'guard_tower';

export const MAX_BUILDING_LEVEL = 3;

export type BuildingCategory = 'economy' | 'kingdom' | 'defense' | 'special' | 'decoration';
export const BUILDING_CATEGORIES: BuildingCategory[] = [
  'economy',
  'kingdom',
  'defense',
  'special',
  'decoration',
];

export interface BuildingDef {
  id: BuildingType;
  name: string;
  /** Short English description shown in the Info panel. */
  description: string;
  rarity: Rarity;
  category: BuildingCategory;
  /** Seconds a builder needs to construct it (upgrades take longer, see upgradeSeconds). */
  buildSeconds: number;
  /** Footprint in tiles. */
  w: number;
  h: number;
  cost: { coins: number; gems: number };
  /** Player level needed to build it. */
  unlockLevel: number;
  /** Kingdom points per building level. */
  points: number;
  /** Coins for upgrades (level 2 costs 60%, level 3 costs 100%). */
  upgradeCoins: number;
  /** Coin Factory only: coins per hour at levels 1..3. */
  production?: [number, number, number];
}

type RawBuilding = Omit<BuildingDef, 'category' | 'buildSeconds'>;

const META: Record<BuildingType, { category: BuildingCategory; buildSeconds: number }> = {
  garden: { category: 'decoration', buildSeconds: 15 },
  small_house: { category: 'kingdom', buildSeconds: 30 },
  bridge: { category: 'decoration', buildSeconds: 45 },
  fountain: { category: 'decoration', buildSeconds: 90 },
  modern_house: { category: 'kingdom', buildSeconds: 180 },
  coin_factory: { category: 'economy', buildSeconds: 300 },
  puzzle_tower: { category: 'special', buildSeconds: 600 },
  castle: { category: 'kingdom', buildSeconds: 1800 },
  crystal_tower: { category: 'special', buildSeconds: 1200 },
  royal_palace: { category: 'kingdom', buildSeconds: 3600 },
  town_hall: { category: 'kingdom', buildSeconds: 120 },
  lamp_post: { category: 'decoration', buildSeconds: 10 },
  statue: { category: 'decoration', buildSeconds: 120 },
  wall: { category: 'defense', buildSeconds: 0 },
  gate: { category: 'defense', buildSeconds: 0 },
  guard_tower: { category: 'defense', buildSeconds: 90 },
};

/**
 * How many of each building you may own at Town Hall level 1, 2 and 3. A kingdom without a Town Hall
 * counts as level 1, so older villages keep working.
 */
export const BUILD_LIMITS: Record<BuildingType, [number, number, number]> = {
  garden: [4, 8, 12],
  small_house: [3, 6, 10],
  bridge: [2, 4, 6],
  fountain: [1, 2, 3],
  modern_house: [0, 2, 4],
  coin_factory: [1, 2, 3],
  puzzle_tower: [0, 1, 2],
  castle: [0, 0, 1],
  crystal_tower: [0, 1, 2],
  royal_palace: [0, 0, 1],
  town_hall: [1, 1, 1],
  lamp_post: [4, 8, 12],
  statue: [0, 2, 4],
  wall: [20, 40, 60],
  gate: [0, 2, 4],
  guard_tower: [0, 2, 4],
};

const RAW_BUILDINGS: RawBuilding[] = [
  {
    id: 'garden',
    name: 'Garden',
    description:
      'A small flower garden. It makes your kingdom prettier and adds a few kingdom points.',
    rarity: 'common',
    w: 1,
    h: 1,
    cost: { coins: 30, gems: 0 },
    unlockLevel: 1,
    points: 3,
    upgradeCoins: 40,
  },
  {
    id: 'small_house',
    name: 'Small House',
    description: 'A cosy home for your citizens. The first step of every kingdom.',
    rarity: 'common',
    w: 1,
    h: 1,
    cost: { coins: 50, gems: 0 },
    unlockLevel: 1,
    points: 5,
    upgradeCoins: 70,
  },
  {
    id: 'bridge',
    name: 'Bridge',
    description: 'A wooden bridge over a stream. Pure decoration with a small points bonus.',
    rarity: 'common',
    w: 1,
    h: 1,
    cost: { coins: 60, gems: 0 },
    unlockLevel: 2,
    points: 3,
    upgradeCoins: 60,
  },
  {
    id: 'fountain',
    name: 'Fountain',
    description: 'A sparkling stone fountain. Citizens love to rest beside it.',
    rarity: 'rare',
    w: 1,
    h: 1,
    cost: { coins: 120, gems: 0 },
    unlockLevel: 2,
    points: 6,
    upgradeCoins: 150,
  },
  {
    id: 'modern_house',
    name: 'Modern House',
    description:
      'A stylish two-storey house with big windows. Worth more points than a small house.',
    rarity: 'rare',
    w: 1,
    h: 1,
    cost: { coins: 200, gems: 0 },
    unlockLevel: 3,
    points: 10,
    upgradeCoins: 240,
  },
  {
    id: 'coin_factory',
    name: 'Coin Factory',
    description:
      'Produces coins over time, up to a 4-hour storage cap. Tap it to collect. Upgrade for faster production.',
    rarity: 'epic',
    w: 1,
    h: 1,
    cost: { coins: 300, gems: 0 },
    unlockLevel: 4,
    points: 15,
    upgradeCoins: 350,
    production: [12, 24, 40],
  },
  {
    id: 'puzzle_tower',
    name: 'Puzzle Tower',
    description: 'A tower built from colourful puzzle blocks. It grows taller with every upgrade.',
    rarity: 'epic',
    w: 1,
    h: 1,
    cost: { coins: 500, gems: 0 },
    unlockLevel: 5,
    points: 20,
    upgradeCoins: 600,
  },
  {
    id: 'castle',
    name: 'Castle',
    description: 'A mighty stone castle with towers and flags. Needs a 2x2 area.',
    rarity: 'legendary',
    w: 2,
    h: 2,
    cost: { coins: 900, gems: 0 },
    unlockLevel: 7,
    points: 40,
    upgradeCoins: 1000,
  },
  {
    id: 'crystal_tower',
    name: 'Crystal Tower',
    description: 'A glowing crystal that hums with magic. Built with gems.',
    rarity: 'legendary',
    w: 1,
    h: 1,
    cost: { coins: 0, gems: 30 },
    unlockLevel: 9,
    points: 50,
    upgradeCoins: 800,
  },
  {
    id: 'royal_palace',
    name: 'Royal Palace',
    description: 'The jewel of the kingdom: golden domes and royal towers. Needs a 2x2 area.',
    rarity: 'mythic',
    w: 2,
    h: 2,
    cost: { coins: 2500, gems: 15 },
    unlockLevel: 12,
    points: 100,
    upgradeCoins: 2500,
  },
  {
    id: 'town_hall',
    name: 'Town Hall',
    description:
      'The heart of your kingdom. Upgrading it lets you build more of everything and unlocks bigger buildings.',
    rarity: 'epic',
    w: 2,
    h: 2,
    cost: { coins: 150, gems: 0 },
    unlockLevel: 1,
    points: 12,
    upgradeCoins: 400,
  },
  {
    id: 'lamp_post',
    name: 'Lamp Post',
    description: 'A warm street lamp that makes the village glow.',
    rarity: 'common',
    w: 1,
    h: 1,
    cost: { coins: 20, gems: 0 },
    unlockLevel: 1,
    points: 2,
    upgradeCoins: 25,
  },
  {
    id: 'statue',
    name: 'Hero Statue',
    description: 'A statue honouring the greatest puzzle solver in the realm.',
    rarity: 'rare',
    w: 1,
    h: 1,
    cost: { coins: 150, gems: 0 },
    unlockLevel: 3,
    points: 8,
    upgradeCoins: 120,
  },
  {
    id: 'wall',
    name: 'Wall',
    description:
      'Stone wall that connects to neighbouring walls and gates. Built instantly, ideal for fencing your kingdom.',
    rarity: 'common',
    w: 1,
    h: 1,
    cost: { coins: 10, gems: 0 },
    unlockLevel: 1,
    points: 1,
    upgradeCoins: 20,
  },
  {
    id: 'gate',
    name: 'Gate',
    description: 'A wooden gate that links wall sections and lets your citizens through.',
    rarity: 'common',
    w: 1,
    h: 1,
    cost: { coins: 60, gems: 0 },
    unlockLevel: 3,
    points: 3,
    upgradeCoins: 50,
  },
  {
    id: 'guard_tower',
    name: 'Guard Tower',
    description: 'A watchtower that keeps your kingdom safe and adds a lot of kingdom points.',
    rarity: 'rare',
    w: 1,
    h: 1,
    cost: { coins: 250, gems: 0 },
    unlockLevel: 4,
    points: 10,
    upgradeCoins: 150,
  },
];

export const BUILDINGS: BuildingDef[] = RAW_BUILDINGS.map((b) => ({ ...b, ...META[b.id] }));

/** Walls and gates join up with each other (and with guard towers). */
export const CONNECTS_WALLS: BuildingType[] = ['wall', 'gate', 'guard_tower'];

export function getBuilding(id: BuildingType): BuildingDef {
  return BUILDINGS.find((b) => b.id === id) ?? BUILDINGS[0];
}

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#B7C1DC',
  rare: '#36B8FF',
  epic: '#9B7BFF',
  legendary: '#FFC857',
  mythic: '#FF6B9A',
};

export type KingdomTheme = 'meadow' | 'desert' | 'snow' | 'candy';

export interface ThemeDef {
  id: KingdomTheme;
  name: string;
  /** Kingdom level needed. */
  unlockLevel: number;
  tileA: string;
  tileB: string;
  side: string;
  water: string;
  /** Ground colour of the forest around the village. */
  ground: string;
  /** Dark tone for the locked, overgrown land. */
  wild: string;
}

export const THEMES: ThemeDef[] = [
  {
    id: 'meadow',
    name: 'Meadow',
    unlockLevel: 1,
    tileA: '#8FD14F',
    tileB: '#84C645',
    side: '#4E8F2B',
    water: '#1B4F7A',
    ground: '#3E7A2A',
    wild: '#5C9B38',
  },
  {
    id: 'desert',
    name: 'Desert',
    unlockLevel: 3,
    tileA: '#F2D58C',
    tileB: '#E8C77A',
    side: '#B8893F',
    water: '#2A5C8A',
    ground: '#A98A4A',
    wild: '#C4A663',
  },
  {
    id: 'snow',
    name: 'Snow',
    unlockLevel: 5,
    tileA: '#F1F7FF',
    tileB: '#E1EDFB',
    side: '#8FB0D8',
    water: '#274F86',
    ground: '#9DB6D3',
    wild: '#BCD0E8',
  },
  {
    id: 'candy',
    name: 'Candy',
    unlockLevel: 7,
    tileA: '#FFC1DA',
    tileB: '#FFB0D0',
    side: '#C45C8C',
    water: '#3B3B8F',
    ground: '#C0628F',
    wild: '#E287B2',
  },
];

export function getTheme(id: KingdomTheme): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
