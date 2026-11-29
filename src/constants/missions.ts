export type MissionPeriod = 'daily' | 'weekly';

/** What a puzzle result can add to. */
export type MissionMetric =
  | 'puzzles'
  | 'noHintPuzzles'
  | 'coins'
  | 'endlessRounds'
  | 'threeStar'
  | 'levels'
  | 'xp'
  | 'dailyChallenges';

export interface MissionReward {
  coins: number;
  xp: number;
  gems: number;
}

export interface MissionDef {
  id: string;
  period: MissionPeriod;
  title: string;
  metric: MissionMetric;
  target: number;
  reward: MissionReward;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'd_puzzles',
    period: 'daily',
    title: 'Complete 5 puzzles',
    metric: 'puzzles',
    target: 5,
    reward: { coins: 20, xp: 30, gems: 0 },
  },
  {
    id: 'd_nohint',
    period: 'daily',
    title: 'Solve 3 puzzles without hints',
    metric: 'noHintPuzzles',
    target: 3,
    reward: { coins: 30, xp: 40, gems: 0 },
  },
  {
    id: 'd_coins',
    period: 'daily',
    title: 'Earn 100 coins',
    metric: 'coins',
    target: 100,
    reward: { coins: 25, xp: 30, gems: 0 },
  },
  {
    id: 'd_endless',
    period: 'daily',
    title: 'Complete an Endless round',
    metric: 'endlessRounds',
    target: 1,
    reward: { coins: 25, xp: 30, gems: 0 },
  },
  {
    id: 'd_stars',
    period: 'daily',
    title: 'Get 3 stars in a level',
    metric: 'threeStar',
    target: 1,
    reward: { coins: 30, xp: 40, gems: 0 },
  },
  {
    id: 'w_levels',
    period: 'weekly',
    title: 'Complete 30 levels',
    metric: 'levels',
    target: 30,
    reward: { coins: 150, xp: 150, gems: 3 },
  },
  {
    id: 'w_xp',
    period: 'weekly',
    title: 'Earn 1,000 XP',
    metric: 'xp',
    target: 1000,
    reward: { coins: 100, xp: 0, gems: 2 },
  },
  {
    id: 'w_daily',
    period: 'weekly',
    title: 'Play 3 Daily Challenges',
    metric: 'dailyChallenges',
    target: 3,
    reward: { coins: 100, xp: 100, gems: 2 },
  },
];
