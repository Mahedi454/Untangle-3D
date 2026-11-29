/* eslint-disable @typescript-eslint/no-require-imports -- Metro bundles audio via require() */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type SoundName = 'click' | 'move' | 'hint' | 'victory' | 'fail';

const SOURCES: Record<SoundName | 'music', number> = {
  click: require('../assets/sounds/click.wav'),
  move: require('../assets/sounds/move.wav'),
  hint: require('../assets/sounds/hint.wav'),
  victory: require('../assets/sounds/victory.wav'),
  fail: require('../assets/sounds/fail.wav'),
  music: require('../assets/sounds/music.wav'),
};

export type HapticKind = 'light' | 'medium' | 'success' | 'warning' | 'select';

const players: Partial<Record<SoundName | 'music', AudioPlayer>> = {};
let initialised = false;
let musicPlaying = false;

function getPlayer(name: SoundName | 'music'): AudioPlayer | null {
  try {
    let p = players[name];
    if (!p) {
      p = createAudioPlayer(SOURCES[name]);
      if (name === 'music') {
        p.loop = true;
        p.volume = 0.35;
      } else {
        p.volume = name === 'move' ? 0.5 : 0.9;
      }
      players[name] = p;
    }
    return p;
  } catch (error) {
    console.warn(`[audio] cannot create player "${name}"`, error);
    return null;
  }
}

export const audioService = {
  async init(): Promise<void> {
    if (initialised) return;
    initialised = true;
    try {
      await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
    } catch (error) {
      console.warn('[audio] setAudioMode failed', error);
    }
  },

  /** Plays a one-shot effect. Does nothing if `enabled` is false. */
  play(name: SoundName, enabled: boolean): void {
    if (!enabled) return;
    const p = getPlayer(name);
    if (!p) return;
    try {
      p.seekTo(0).catch(() => undefined);
      p.play();
    } catch (error) {
      console.warn(`[audio] cannot play "${name}"`, error);
    }
  },

  startMusic(): void {
    if (musicPlaying) return;
    const p = getPlayer('music');
    if (!p) return;
    try {
      p.play();
      musicPlaying = true;
    } catch (error) {
      console.warn('[audio] cannot start music', error);
    }
  },

  stopMusic(): void {
    if (!musicPlaying) return;
    try {
      players.music?.pause();
    } catch (error) {
      console.warn('[audio] cannot stop music', error);
    }
    musicPlaying = false;
  },

  /** Vibration / haptic feedback, independent from sound settings. */
  haptic(kind: HapticKind, enabled: boolean): void {
    if (!enabled || Platform.OS === 'web') return;
    try {
      switch (kind) {
        case 'light':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'select':
          void Haptics.selectionAsync();
          break;
        case 'success':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'warning':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
      }
    } catch (error) {
      console.warn('[haptics] failed', error);
    }
  },
};
