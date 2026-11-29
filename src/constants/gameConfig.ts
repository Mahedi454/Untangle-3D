export const GameConfig = {
  /** Board node base radius in px at a 360px board. Scaled with board size at render time. */
  nodeRadius: 17,
  /** Hit-test radius multiplier for touches. */
  touchRadiusFactor: 2.0,
  /** Padding (normalized) kept clear at board edges. */
  boardPadding: 0.06,
  /** Minimum distance (normalized) between node centers while dragging. */
  minNodeSeparation: 0.055,
  maxUndo: 100,
  hintsPerLevel: 3,
  hintsPerEndlessRound: 2,
  hintCost: 10,
  coinsPerStar: 5,
  baseCoinsPerLevel: 10,
  endlessBaseTime: 90,
  endlessTimePerNode: 6,
  endlessLives: 3,
  starThresholds: { three: 0.8, two: 0.5 },
  dailyBonusCoins: 50,
  storageKeys: {
    progress: 'untangle3d/progress/v1',
    settings: 'untangle3d/settings/v1',
  },
  privacyPolicyUrl: 'https://example.com/untangle-3d/privacy',
} as const;

export const NODE_COLORS = [
  '#7653DC',
  '#EE72AD',
  '#FFD166',
  '#28B99E',
  '#4DA8FF',
  '#FF8A5B',
  '#FA5376',
  '#9B6BFF',
] as const;
