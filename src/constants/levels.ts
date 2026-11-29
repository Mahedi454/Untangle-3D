import type { Difficulty } from '../types/game.types';

export const TOTAL_LEVELS = 100;

export interface DifficultyBand {
  id: Difficulty;
  label: string;
  firstLevel: number;
  lastLevel: number;
  nodes: [number, number];
  edgeFactor: [number, number];
  minCrossings: [number, number];
  scramble: [number, number];
  /** Seconds per node for a perfect time. */
  secondsPerNode: number;
  color: string;
}

export const DIFFICULTY_BANDS: DifficultyBand[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    firstLevel: 1,
    lastLevel: 10,
    nodes: [5, 7],
    edgeFactor: [1.2, 1.4],
    minCrossings: [1, 3],
    scramble: [0.2, 0.6],
    secondsPerNode: 6,
    color: '#28B99E',
  },
  {
    id: 'easy',
    label: 'Easy',
    firstLevel: 11,
    lastLevel: 30,
    nodes: [7, 10],
    edgeFactor: [1.4, 1.6],
    minCrossings: [3, 6],
    scramble: [0.5, 0.8],
    secondsPerNode: 6.5,
    color: '#4DA8FF',
  },
  {
    id: 'medium',
    label: 'Medium',
    firstLevel: 31,
    lastLevel: 60,
    nodes: [10, 14],
    edgeFactor: [1.6, 1.8],
    minCrossings: [6, 12],
    scramble: [1, 1],
    secondsPerNode: 7,
    color: '#FFB020',
  },
  {
    id: 'hard',
    label: 'Hard',
    firstLevel: 61,
    lastLevel: 80,
    nodes: [14, 18],
    edgeFactor: [1.8, 2.0],
    minCrossings: [12, 20],
    scramble: [1, 1],
    secondsPerNode: 7.5,
    color: '#EE72AD',
  },
  {
    id: 'expert',
    label: 'Expert',
    firstLevel: 81,
    lastLevel: 100,
    nodes: [18, 24],
    edgeFactor: [2.0, 2.2],
    minCrossings: [20, 32],
    scramble: [1, 1],
    secondsPerNode: 8,
    color: '#FA5376',
  },
];

export function getBand(difficulty: Difficulty): DifficultyBand {
  return DIFFICULTY_BANDS.find((b) => b.id === difficulty) ?? DIFFICULTY_BANDS[0];
}

export function getBandForLevel(level: number): DifficultyBand {
  const l = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(level)));
  return DIFFICULTY_BANDS.find((b) => l >= b.firstLevel && l <= b.lastLevel) ?? DIFFICULTY_BANDS[0];
}
