/**
 * Privacy-friendly, local-only analytics. Events are kept in a small in-memory ring buffer
 * (useful for debugging and for future opt-in reporting). Nothing leaves the device.
 */
export type AnalyticsEvent =
  | 'app_open'
  | 'level_start'
  | 'level_complete'
  | 'endless_start'
  | 'endless_game_over'
  | 'daily_start'
  | 'daily_complete'
  | 'hint_used'
  | 'achievement_unlocked'
  | 'progress_reset';

interface LoggedEvent {
  name: AnalyticsEvent;
  at: number;
  params?: Record<string, string | number | boolean>;
}

const MAX_EVENTS = 100;
const buffer: LoggedEvent[] = [];

export const analyticsService = {
  track(name: AnalyticsEvent, params?: Record<string, string | number | boolean>): void {
    buffer.push({ name, at: Date.now(), params });
    if (buffer.length > MAX_EVENTS) buffer.shift();
  },
  recent(): readonly LoggedEvent[] {
    return buffer;
  },
  clear(): void {
    buffer.length = 0;
  },
};
