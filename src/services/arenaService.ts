import { createCoalescer, retryOnTransient, withRetry } from '../api/network';
import { ensureSession, isBackendConfigured, supabase } from '../api/supabase';
import { useProgressStore } from '../store/progressStore';

export interface BattleSubmission {
  level: number;
  rival: string;
  rivalTime: number;
  yourTime: number | null;
}

export type ServerBattle =
  | { ok: true; won: boolean; delta: number; trophies: number }
  | { ok: false; error: 'auth' | 'invalid' | 'too_fast' | 'daily_limit' | 'network' };

export interface LeaderboardEntry {
  rank: number;
  username: string;
  trophies: number;
}

export interface ArenaBoard {
  top: LeaderboardEntry[];
  me: { rank: number; trophies: number } | null;
}

const coalesce = createCoalescer();

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Turns the record_battle answer into a typed result (never trusts the shape). */
export function parseBattleResponse(raw: unknown): ServerBattle {
  if (!isObj(raw)) return { ok: false, error: 'network' };
  if (raw.ok === true && typeof raw.trophies === 'number' && typeof raw.delta === 'number') {
    return { ok: true, won: raw.won === true, delta: raw.delta, trophies: raw.trophies };
  }
  const e = raw.error;
  if (e === 'auth' || e === 'invalid' || e === 'too_fast' || e === 'daily_limit') {
    return { ok: false, error: e };
  }
  return { ok: false, error: 'network' };
}

/** Turns the get_arena_leaderboard answer into a typed board, dropping malformed rows. */
export function parseBoard(raw: unknown): ArenaBoard {
  const board: ArenaBoard = { top: [], me: null };
  if (!isObj(raw)) return board;
  if (Array.isArray(raw.top)) {
    for (const r of raw.top) {
      if (
        isObj(r) &&
        typeof r.rank === 'number' &&
        typeof r.username === 'string' &&
        typeof r.trophies === 'number'
      ) {
        board.top.push({ rank: r.rank, username: r.username, trophies: r.trophies });
      }
    }
  }
  if (isObj(raw.me) && typeof raw.me.rank === 'number' && typeof raw.me.trophies === 'number') {
    board.me = { rank: raw.me.rank, trophies: raw.me.trophies };
  }
  return board;
}

/**
 * Sends a finished battle to the server. The server decides the result and the trophies; on success
 * the local trophy count is replaced with the server's. Offline or signed out: the local result
 * stands until the next sync.
 */
export async function submitBattle(b: BattleSubmission): Promise<ServerBattle> {
  if (!isBackendConfigured || !supabase) return { ok: false, error: 'network' };
  try {
    if (!(await ensureSession())) return { ok: false, error: 'auth' };
    const { data, error } = await supabase.rpc('record_battle', {
      p_level: b.level,
      p_rival: b.rival,
      p_rival_time: b.rivalTime,
      p_your_time: b.yourTime,
    });
    if (error) return { ok: false, error: 'network' };
    const result = parseBattleResponse(data);
    if (result.ok) useProgressStore.getState().setTrophies(result.trophies);
    return result;
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Adopts the server's trophy count (the server is the source of truth once it has a row). */
export async function syncTrophies(): Promise<void> {
  if (!isBackendConfigured || !supabase) return;
  const client = supabase;
  try {
    const uid = await ensureSession();
    if (!uid) return;
    const { data, error } = await withRetry(
      async () => client.from('player_stats').select('trophies').eq('user_id', uid).maybeSingle(),
      retryOnTransient,
    );
    if (!error && data && typeof data.trophies === 'number') {
      useProgressStore.getState().setTrophies(data.trophies);
    }
  } catch {
    // keep the local value
  }
}

/**
 * The global Arena ranking, or null when offline / not signed in. A read, so it retries transient
 * failures, and screens asking at the same moment share one request.
 */
export function fetchArenaBoard(limit = 50): Promise<ArenaBoard | null> {
  if (!isBackendConfigured || !supabase) return Promise.resolve(null);
  const client = supabase;
  return coalesce(`board:${limit}`, async () => {
    try {
      if (!(await ensureSession())) return null;
      const { data, error } = await withRetry(
        async () => client.rpc('get_arena_leaderboard', { p_limit: limit }),
        retryOnTransient,
      );
      return error ? null : parseBoard(data);
    } catch {
      return null;
    }
  });
}
