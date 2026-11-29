import { ensureSession, isBackendConfigured, supabase } from '../api/supabase';

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 16;

export type UsernameError = 'length' | 'chars' | 'reserved' | 'taken' | 'cooldown' | 'network';

const RESERVED = new Set([
  'admin',
  'administrator',
  'moderator',
  'support',
  'system',
  'untangle',
  'untangle3d',
  'player',
  'guest',
  'anonymous',
  'official',
]);

/** Canonical form used for uniqueness checks ("Neo" and "neo" are the same name). */
export function normalizeUsername(name: string): string {
  return name.trim().toLowerCase();
}

/** Pure format validation. Letters, digits and underscore only, 3–16 chars. */
export function validateUsername(name: string): UsernameError | null {
  const n = name.trim();
  if (n.length < USERNAME_MIN || n.length > USERNAME_MAX) return 'length';
  if (!/^[A-Za-z0-9_]+$/.test(n)) return 'chars';
  if (RESERVED.has(normalizeUsername(n))) return 'reserved';
  return null;
}

export type ClaimResult = { ok: true; username: string } | { ok: false; error: UsernameError };

/** Maps the jsonb returned by the `claim_username` SQL function to a ClaimResult. */
export function parseClaimResponse(data: unknown): ClaimResult {
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'network' };
  const r = data as { ok?: unknown; username?: unknown; error?: unknown };
  if (r.ok === true && typeof r.username === 'string') return { ok: true, username: r.username };
  switch (r.error) {
    case 'taken':
      return { ok: false, error: 'taken' };
    case 'reserved':
      return { ok: false, error: 'reserved' };
    case 'cooldown':
      return { ok: false, error: 'cooldown' };
    case 'invalid':
      return { ok: false, error: 'chars' };
    default:
      return { ok: false, error: 'network' };
  }
}

/**
 * Claims a username.
 * - With Supabase configured, the name is reserved atomically on the server (case-insensitive,
 *   permanent), so no other player can ever take it. If the server cannot be reached the claim
 *   fails with 'network' and nothing is saved locally, so names can't be duplicated offline.
 * - Without Supabase (no env vars), only format rules and reserved names are enforced and the
 *   name is unique per install only.
 */
export async function claimUsername(name: string): Promise<ClaimResult> {
  const error = validateUsername(name);
  if (error) return { ok: false, error };
  const username = name.trim();
  if (!isBackendConfigured || !supabase) return { ok: true, username };

  const uid = await ensureSession();
  if (!uid) return { ok: false, error: 'network' };
  try {
    const { data, error: rpcError } = await supabase.rpc('claim_username', {
      p_username: username,
    });
    if (rpcError) return { ok: false, error: 'network' };
    return parseClaimResponse(data);
  } catch {
    return { ok: false, error: 'network' };
  }
}

/**
 * Changes the username of a signed-in account (server: once every 30 days, still unique).
 * Without a backend the change is applied locally with no cooldown.
 */
export async function changeUsername(name: string): Promise<ClaimResult> {
  const error = validateUsername(name);
  if (error) return { ok: false, error };
  const username = name.trim();
  if (!isBackendConfigured || !supabase) return { ok: true, username };

  const uid = await ensureSession();
  if (!uid) return { ok: false, error: 'network' };
  try {
    const { data, error: rpcError } = await supabase.rpc('change_username', {
      p_username: username,
    });
    if (rpcError) return { ok: false, error: 'network' };
    return parseClaimResponse(data);
  } catch {
    return { ok: false, error: 'network' };
  }
}
