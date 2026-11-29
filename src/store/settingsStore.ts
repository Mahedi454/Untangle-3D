import { create } from 'zustand';
import { defaultSettings, storageService } from '../services/storageService';
import type { Settings } from '../types/user.types';

interface SettingsState extends Settings {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<Settings>) => void;
}

function pickSettings(s: SettingsState): Settings {
  return {
    sound: s.sound,
    music: s.music,
    vibration: s.vibration,
    theme: s.theme,
    language: s.language,
  };
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...defaultSettings,
  hydrated: false,
  hydrate: async () => {
    const loaded = await storageService.loadSettings();
    set({ ...loaded, hydrated: true });
  },
  update: (patch) => {
    set(patch);
    void storageService.saveSettings(pickSettings(get()));
  },
}));
