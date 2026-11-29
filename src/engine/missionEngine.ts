import {
  MISSIONS,
  type MissionDef,
  type MissionMetric,
  type MissionPeriod,
  type MissionReward,
} from '../constants/missions';
import type { MissionEntry, MissionState } from '../types/user.types';
import { dateKey } from '../utils/formatting';

/** Monday of the week containing `date`, as a local date key. */
export function weekKey(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return dateKey(d);
}

export function periodKey(period: MissionPeriod, now: Date): string {
  return period === 'daily' ? dateKey(now) : weekKey(now);
}

function freshEntries(period: MissionPeriod): Record<string, MissionEntry> {
  const entries: Record<string, MissionEntry> = {};
  for (const m of MISSIONS) {
    if (m.period === period) entries[m.id] = { progress: 0, claimed: false };
  }
  return entries;
}

export function emptyMissions(now: Date = new Date()): MissionState {
  return {
    dailyKey: periodKey('daily', now),
    weeklyKey: periodKey('weekly', now),
    daily: freshEntries('daily'),
    weekly: freshEntries('weekly'),
  };
}

/** Starts a new day / week when the stored period is out of date. Pure. */
export function refreshMissions(state: MissionState, now: Date = new Date()): MissionState {
  let next = state;
  const dk = periodKey('daily', now);
  const wk = periodKey('weekly', now);
  if (state.dailyKey !== dk) next = { ...next, dailyKey: dk, daily: freshEntries('daily') };
  if (state.weeklyKey !== wk) next = { ...next, weeklyKey: wk, weekly: freshEntries('weekly') };
  return next;
}

export type MissionEvent = Partial<Record<MissionMetric, number>>;

/** Adds an event (a solved puzzle) to every matching mission. Pure. */
export function applyMissionEvent(
  state: MissionState,
  event: MissionEvent,
  now: Date = new Date(),
): MissionState {
  const current = refreshMissions(state, now);
  const bump = (period: MissionPeriod, entries: Record<string, MissionEntry>) => {
    const out = { ...entries };
    for (const m of MISSIONS) {
      if (m.period !== period) continue;
      const add = event[m.metric] ?? 0;
      if (add <= 0) continue;
      const entry = out[m.id] ?? { progress: 0, claimed: false };
      out[m.id] = { ...entry, progress: Math.min(m.target, entry.progress + add) };
    }
    return out;
  };
  return {
    ...current,
    daily: bump('daily', current.daily),
    weekly: bump('weekly', current.weekly),
  };
}

export interface MissionView {
  def: MissionDef;
  progress: number;
  complete: boolean;
  claimed: boolean;
}

export function listMissions(
  state: MissionState,
  period: MissionPeriod,
  now: Date = new Date(),
): MissionView[] {
  const current = refreshMissions(state, now);
  const entries = period === 'daily' ? current.daily : current.weekly;
  return MISSIONS.filter((m) => m.period === period).map((def) => {
    const e = entries[def.id] ?? { progress: 0, claimed: false };
    return { def, progress: e.progress, complete: e.progress >= def.target, claimed: e.claimed };
  });
}

/** Marks a completed mission as claimed and returns its reward, or null if it can't be claimed. */
export function claimMission(
  state: MissionState,
  id: string,
  now: Date = new Date(),
): { state: MissionState; reward: MissionReward } | null {
  const current = refreshMissions(state, now);
  const def = MISSIONS.find((m) => m.id === id);
  if (!def) return null;
  const entries = def.period === 'daily' ? current.daily : current.weekly;
  const entry = entries[id];
  if (!entry || entry.claimed || entry.progress < def.target) return null;
  const updated = { ...entries, [id]: { ...entry, claimed: true } };
  return {
    state:
      def.period === 'daily' ? { ...current, daily: updated } : { ...current, weekly: updated },
    reward: def.reward,
  };
}

/** Number of completed-but-unclaimed missions (for a badge). */
export function claimableCount(state: MissionState, now: Date = new Date()): number {
  return (
    listMissions(state, 'daily', now).filter((m) => m.complete && !m.claimed).length +
    listMissions(state, 'weekly', now).filter((m) => m.complete && !m.claimed).length
  );
}

/** Milliseconds until the daily / weekly reset (local time). */
export function msUntilReset(period: MissionPeriod, now: Date = new Date()): number {
  const next =
    period === 'daily'
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      : (() => {
          const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          d.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7)));
          return d;
        })();
  return next.getTime() - now.getTime();
}
