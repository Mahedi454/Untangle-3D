import { useCallback, useEffect } from 'react';
import { audioService, type HapticKind, type SoundName } from '../services/audioService';
import { useSettingsStore } from '../store/settingsStore';

/** Plays effects and haptics honouring the independent sound / vibration settings. */
export function useSound() {
  const sound = useSettingsStore((s) => s.sound);
  const vibration = useSettingsStore((s) => s.vibration);

  const play = useCallback((name: SoundName) => audioService.play(name, sound), [sound]);
  const haptic = useCallback(
    (kind: HapticKind) => audioService.haptic(kind, vibration),
    [vibration],
  );
  /** Button click: sound + light haptic. */
  const click = useCallback(() => {
    audioService.play('click', sound);
    audioService.haptic('light', vibration);
  }, [sound, vibration]);

  return { play, haptic, click };
}

/** Starts / stops the looping background music following the music setting. Mount once. */
export function useBackgroundMusic(): void {
  const music = useSettingsStore((s) => s.music);
  const hydrated = useSettingsStore((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    void audioService.init().then(() => {
      if (music) audioService.startMusic();
      else audioService.stopMusic();
    });
  }, [music, hydrated]);
}
