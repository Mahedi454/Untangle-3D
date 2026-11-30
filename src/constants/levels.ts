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
    lastLevel: 50,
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
    firstLevel: 51,
    lastLevel: 125,
    nodes: [7, 9],
    edgeFactor: [1.4, 1.55],
    minCrossings: [3, 5],
    scramble: [0.5, 0.8],
    secondsPerNode: 6.5,
    timeLimit: 180,
    color: '#4DA8FF',
  },
  {
    id: 'medium',
    label: 'Medium',
    firstLevel: 126,
    lastLevel: 225,
    nodes: [9, 12],
    edgeFactor: [1.55, 1.7],
    minCrossings: [5, 8],
    scramble: [0.8, 1],
    secondsPerNode: 7,
    timeLimit: 300,
    color: '#FFB020',
  },
  {
    id: 'hard',
    label: 'Hard',
    firstLevel: 226,
    lastLevel: 375,
    nodes: [12, 16],
    edgeFactor: [1.7, 1.85],
    minCrossings: [8, 12],
    scramble: [1, 1],
    secondsPerNode: 7.5,
    timeLimit: 480,
    color: '#EE72AD',
  },
  {
    id: 'expert',
    label: 'Expert',
    firstLevel: 376,
    lastLevel: 550,
    nodes: [16, 20],
    edgeFactor: [1.85, 2.0],
    minCrossings: [12, 18],
    scramble: [1, 1],
    secondsPerNode: 8,
    timeLimit: 600,
    color: '#FA5376',
  },
  {
    id: 'master',
    label: 'Master',
    firstLevel: 551,
    lastLevel: 750,
    nodes: [20, 24],
    edgeFactor: [2.0, 2.1],
    minCrossings: [18, 26],
    scramble: [1, 1],
    secondsPerNode: 8.5,
    timeLimit: 720,
    color: '#9B5CFF',
  },
  {
    id: 'legend',
    label: 'Legend',
    firstLevel: 751,
    lastLevel: 1000,
    nodes: [24, 30],
    edgeFactor: [2.1, 2.25],
    minCrossings: [26, 40],
    scramble: [1, 1],
    secondsPerNode: 9,
    timeLimit: 900,
    color: '#F5B301',
  },
];

export function getBand(difficulty: Difficulty): DifficultyBand {
  return DIFFICULTY_BANDS.find((b) => b.id === difficulty) ?? DIFFICULTY_BANDS[0];
}

export function getBandForLevel(level: number): DifficultyBand {
  const l = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(level)));
  return DIFFICULTY_BANDS.find((b) => l >= b.firstLevel && l <= b.lastLevel) ?? DIFFICULTY_BANDS[0];
}
