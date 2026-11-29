import { useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { darkTheme, lightTheme, type Theme } from '../constants/colors';
import { translate, type TranslationKey } from '../constants/i18n';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';

/** Resolved theme following the theme setting (light / dark / system). */
export function useTheme(): Theme {
  const mode = useSettingsStore((s) => s.theme);
  const system = useColorScheme();
  const dark = mode === 'system' ? system === 'dark' : mode === 'dark';
  return dark ? darkTheme : lightTheme;
}

/** Translation helper bound to the selected language. */
export function useT(): (key: TranslationKey) => string {
  const language = useSettingsStore((s) => s.language);
  return useCallback((key: TranslationKey) => translate(language, key), [language]);
}

/** Convenience selectors for the live puzzle. */
export function useGame() {
  const session = useGameStore((s) => s.session);
  const status = useGameStore((s) => s.status);
  const mode = useGameStore((s) => s.mode);
  const level = useGameStore((s) => s.level);
  return {
    session,
    status,
    mode,
    level,
    intersections: session?.intersections ?? 0,
    moves: session?.moves ?? 0,
    hintsLeft: session?.hintsLeft ?? 0,
    canUndo: (session?.history.length ?? 0) > 0,
  };
}
