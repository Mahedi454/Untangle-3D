import { Platform, type TextStyle } from 'react-native';

const family = Platform.select({
  ios: 'Avenir Next',
  android: 'sans-serif-medium',
  default: 'System',
});

export const Typography: Record<
  'display' | 'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'button' | 'number',
  TextStyle
> = {
  display: { fontFamily: family, fontSize: 40, fontWeight: '900', letterSpacing: 1 },
  title: { fontFamily: family, fontSize: 28, fontWeight: '800' },
  heading: { fontFamily: family, fontSize: 22, fontWeight: '800' },
  subheading: { fontFamily: family, fontSize: 17, fontWeight: '700' },
  body: { fontFamily: family, fontSize: 15, fontWeight: '500' },
  caption: { fontFamily: family, fontSize: 12, fontWeight: '600' },
  button: { fontFamily: family, fontSize: 18, fontWeight: '800', letterSpacing: 0.5 },
  number: { fontFamily: family, fontSize: 20, fontWeight: '800' },
};
