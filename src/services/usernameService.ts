export const USERNAME_MIN = 3;
export const USERNAME_MAX = 16;

export type UsernameError = 'length' | 'chars' | 'reserved' | 'taken';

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

/**
 * Claims a username. This is the single place to plug in a server: a global "no one else can
 * take this name" guarantee requires a backend that atomically reserves the normalized name.
 * Without a backend, the check is limited to format rules and reserved names, so uniqueness
 * is only enforced on this device (one permanent username per install).
 */
export async function claimUsername(name: string): Promise<ClaimResult> {
  const error = validateUsername(name);
  if (error) return { ok: false, error };
  return { ok: true, username: name.trim() };
}
