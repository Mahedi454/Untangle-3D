export const Brand = {
  primary: '#7653DC',
  primaryLight: '#9B7DF0',
  primaryDark: '#5638B5',
  secondary: '#EE72AD',
  secondaryDark: '#D24F8F',
  accent: '#FFD166',
  accentDark: '#F2B33D',
  success: '#28B99E',
  successDark: '#1C9A83',
  danger: '#FA5376',
  dangerDark: '#D8365A',
  white: '#FFFFFF',
  black: '#000000',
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

export const lightTheme: Theme = {
  dark: false,
  background: '#F5F2FF',
  backgroundGradient: ['#F5F2FF', '#E9E1FF', '#FBE6F1'],
  surface: 'rgba(255,255,255,0.75)',
  surfaceStrong: '#FFFFFF',
  card: '#FFFFFF',
  border: 'rgba(118,83,220,0.18)',
  text: '#2A2352',
  textMuted: '#7B7599',
  boardBackground: ['#FFFFFF', '#EFE9FF'],
  boardGrid: 'rgba(118,83,220,0.08)',
  edge: '#5A4A9A',
  edgeShadow: 'rgba(42,35,82,0.18)',
  shadow: '#4B3A9E',
};

export const darkTheme: Theme = {
  dark: true,
  background: '#17152B',
  backgroundGradient: ['#17152B', '#211D40', '#2C1F45'],
  surface: 'rgba(255,255,255,0.08)',
  surfaceStrong: '#262245',
  card: '#262245',
  border: 'rgba(255,255,255,0.12)',
  text: '#F3F0FF',
  textMuted: '#A59FC7',
  boardBackground: ['#2B2750', '#1E1B3A'],
  boardGrid: 'rgba(255,255,255,0.06)',
  edge: '#B9AEE8',
  edgeShadow: 'rgba(0,0,0,0.4)',
  shadow: '#000000',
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
