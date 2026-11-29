import type { Difficulty } from '../types/game.types';

export const TOTAL_LEVELS = 1000;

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
  /** Fixed countdown (seconds) for every level of this difficulty. */
  timeLimit: number;
  color: string;
}

export const DIFFICULTY_BANDS: DifficultyBand[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    firstLevel: 1,
    lastLevel: 100,
    nodes: [5, 7],
    edgeFactor: [1.2, 1.4],
    minCrossings: [1, 3],
    scramble: [0.2, 0.6],
    secondsPerNode: 6,
    timeLimit: 120,
    color: '#28B99E',
  },
  {
    id: 'easy',
    label: 'Easy',
    firstLevel: 101,
    lastLevel: 300,
    nodes: [7, 10],
    edgeFactor: [1.4, 1.6],
    minCrossings: [3, 6],
    scramble: [0.5, 0.8],
    secondsPerNode: 6.5,
    timeLimit: 180,
    color: '#4DA8FF',
  },
  {
    id: 'medium',
    label: 'Medium',
    firstLevel: 301,
    lastLevel: 600,
    nodes: [10, 14],
    edgeFactor: [1.6, 1.8],
    minCrossings: [6, 12],
    scramble: [1, 1],
    secondsPerNode: 7,
    timeLimit: 300,
    color: '#FFB020',
  },
  {
    id: 'hard',
    label: 'Hard',
    firstLevel: 601,
    lastLevel: 800,
    nodes: [14, 19],
    edgeFactor: [1.8, 2.0],
    minCrossings: [12, 20],
    scramble: [1, 1],
    secondsPerNode: 7.5,
    timeLimit: 480,
    color: '#EE72AD',
  },
  {
    id: 'expert',
    label: 'Expert',
    firstLevel: 801,
    lastLevel: 1000,
    nodes: [19, 28],
    edgeFactor: [2.0, 2.2],
    minCrossings: [20, 40],
    scramble: [1, 1],
    secondsPerNode: 8,
    timeLimit: 600,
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
