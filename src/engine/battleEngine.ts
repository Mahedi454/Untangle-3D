import { hashString } from '../utils/random';

/**
 * Puzzle battles: you race a rival to solve a puzzle. For now the rival is simulated on the device
 * (its solve time is derived from the puzzle's par time and your trophies); real opponents need the
 * online phase. Winning earns trophies, losing costs some.
 */

export type LeagueId = 'bronze' | 'silver' | 'gold' | 'crystal' | 'master' | 'champion';

export const LEAGUES: { id: LeagueId; min: number; color: string }[] = [
  { id: 'bronze', min: 0, color: '#C98B5B' },
  { id: 'silver', min: 100, color: '#C4CCDD' },
  { id: 'gold', min: 300, color: '#FFC857' },
  { id: 'crystal', min: 600, color: '#45E6D2' },
  { id: 'master', min: 1000, color: '#B58CFF' },
  { id: 'champion', min: 1500, color: '#FF6B9A' },
];

export interface LeagueInfo {
  index: number;
  id: LeagueId;
  color: string;
  /** Trophies at which the next league starts, or null in the top league. */
  nextAt: number | null;
  /** 0..1 progress inside the current league. */
  progress: number;
}

export function leagueFor(trophies: number): LeagueInfo {
  const t = Math.max(0, Math.floor(trophies));
  let index = 0;
  for (let i = 0; i < LEAGUES.length; i++) if (t >= LEAGUES[i].min) index = i;
  const cur = LEAGUES[index];
  const next = LEAGUES[index + 1];
  return {
    index,
    id: cur.id,
    color: cur.color,
    nextAt: next ? next.min : null,
    progress: next ? (t - cur.min) / (next.min - cur.min) : 1,
  };
}

export const WIN_TROPHIES = 28;
export const LOSS_TROPHIES = 14;

/** Trophy change for a result; trophies never drop below zero. */
export function trophyChange(trophies: number, won: boolean): number {
  return won ? WIN_TROPHIES : -Math.min(Math.max(0, trophies), LOSS_TROPHIES);
}

const RIVAL_NAMES = [
  'Mira',
  'Doran',
  'Kestrel',
  'Lumi',
  'Orin',
  'Selka',
  'Bram',
  'Yara',
  'Tobin',
  'Vex',
  'Nova',
  'Ember',
  'Quill',
  'Rook',
  'Sable',
  'Thorne',
];

export interface Rival {
  name: string;
  /** Seconds the rival needs to solve the puzzle: beat it to win. */
  time: number;
}

/**
 * A rival for a puzzle. Beginners face slow rivals (1.8x par time); at 1200+ trophies the rival
 * solves at par. Always at least 10 seconds and always beatable inside the time limit.
 */
export function rivalFor(
  trophies: number,
  parTime: number,
  timeLimit: number,
  seedText: string,
): Rival {
  const h = hashString(seedText);
  const strength = Math.min(1, Math.max(0, trophies) / 1200);
  const factor = 1.8 - 0.8 * strength;
  const jitter = 0.9 + (h % 21) / 100;
  const cap = Math.max(10, Math.floor(timeLimit * 0.9));
  const time = Math.min(cap, Math.max(10, Math.round(parTime * factor * jitter)));
  return { name: RIVAL_NAMES[h % RIVAL_NAMES.length], time };
}

/** You win by solving the puzzle faster than the rival. */
export function didWin(yourTime: number | null, rivalTime: number): boolean {
  return yourTime !== null && yourTime < rivalTime;
}
