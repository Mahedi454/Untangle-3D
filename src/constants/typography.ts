import type { TextStyle } from 'react-native';

/** Font family names registered in app/_layout.tsx (Poppins for headings, Inter for body). */
export const Fonts = {
  heading: 'Poppins_700Bold',
  headingExtra: 'Poppins_800ExtraBold',
  headingSemi: 'Poppins_600SemiBold',
  body: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export type TypographyKey =
  'display' | 'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'button' | 'number';

export const Typography: Record<TypographyKey, TextStyle> = {
  display: { fontFamily: Fonts.headingExtra, fontSize: 38, letterSpacing: 1 },
  title: { fontFamily: Fonts.headingExtra, fontSize: 26 },
  heading: { fontFamily: Fonts.heading, fontSize: 21 },
  subheading: { fontFamily: Fonts.headingSemi, fontSize: 16 },
  body: { fontFamily: Fonts.body, fontSize: 14 },
  caption: { fontFamily: Fonts.bodySemi, fontSize: 12 },
  button: { fontFamily: Fonts.heading, fontSize: 17, letterSpacing: 0.4 },
  number: { fontFamily: Fonts.headingExtra, fontSize: 20 },
};
