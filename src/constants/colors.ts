/** UNTANGLE 3D palette. Names are kept stable; values follow the premium navy/purple/cyan/gold system. */
export const Brand = {
  primary: '#6C4BFF',
  primaryLight: '#9B7BFF',
  primaryDark: '#4F33D6',
  /** Coral pink: special events, premium accents. */
  secondary: '#FF6B9A',
  secondaryDark: '#E04D7E',
  /** Golden yellow: coins, rewards, achievements. */
  accent: '#FFC857',
  accentDark: '#F0A92E',
  /** Mint green: success, completion. */
  success: '#36D99A',
  successDark: '#22B67B',
  danger: '#FF647C',
  dangerDark: '#E0435D',
  /** Electric blue: interactive puzzle elements. */
  blue: '#36B8FF',
  blueDark: '#1E94D8',
  /** Aqua cyan: secondary highlights and progress. */
  cyan: '#45E6D2',
  white: '#FFFFFF',
  black: '#000000',
} as const;

/** Gradient presets used across buttons, bars and cards. */
export const Gradients = {
  primary: ['#6C4BFF', '#36B8FF'],
  progress: ['#36B8FF', '#45E6D2'],
  coin: ['#FFC857', '#FF9F43'],
  premium: ['#6C4BFF', '#FF6B9A'],
  success: ['#45E6D2', '#36D99A'],
} as const;

export interface Theme {
  dark: boolean;
  background: string;
  backgroundGradient: readonly [string, string, string];
  surface: string;
  surfaceStrong: string;
  card: string;
  border: string;
  text: string;
  textMuted: string;
  boardBackground: readonly [string, string];
  boardGrid: string;
  edge: string;
  edgeShadow: string;
  shadow: string;
}

export const darkTheme: Theme = {
  dark: true,
  background: '#10152B',
  backgroundGradient: ['#10152B', '#151B38', '#1B1740'],
  surface: '#252F50',
  surfaceStrong: '#1B2340',
  card: '#1B2340',
  border: 'rgba(183,193,220,0.14)',
  text: '#FFFFFF',
  textMuted: '#B7C1DC',
  boardBackground: ['#252F50', '#1B2340'],
  boardGrid: 'rgba(183,193,220,0.07)',
  edge: '#36B8FF',
  edgeShadow: 'rgba(0,0,0,0.45)',
  shadow: '#000000',
};

export const lightTheme: Theme = {
  dark: false,
  background: '#F3F5FF',
  backgroundGradient: ['#F3F5FF', '#E8E9FF', '#F8E9F6'],
  surface: 'rgba(108,75,255,0.07)',
  surfaceStrong: '#FFFFFF',
  card: '#FFFFFF',
  border: 'rgba(108,75,255,0.16)',
  text: '#10152B',
  textMuted: '#5C6788',
  boardBackground: ['#FFFFFF', '#E9ECFF'],
  boardGrid: 'rgba(108,75,255,0.08)',
  edge: '#2A8FD8',
  edgeShadow: 'rgba(16,21,43,0.16)',
  shadow: '#3B2FA0',
};

/** Soft lighten/darken helpers for gradient highlights on nodes and buttons. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const f = (c: number) => Math.round((t - c) * p + c);
  return `#${((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1)}`;
}
