import { AppState } from 'react-native';
import { create } from 'zustand';
import { retryOnTransient, withRetry } from '../api/network';
import { ensureSession, isBackendConfigured, supabase } from '../api/supabase';
import { pickProgress, useProgressStore } from '../store/progressStore';
import { syncTrophies } from './arenaService';
import { mergeProgress } from './progressMerge';
import { sanitizeProgress } from './storageService';

/** True once the startup sync finished (or was skipped / timed out), so routing can proceed. */
export const useSyncStatus = create<{ done: boolean }>(() => ({ done: !isBackendConfigured }));

/** Max time the app waits for the username check before continuing (rest syncs in background). */
const IDENTITY_TIMEOUT_MS = 2500;
const PUSH_DEBOUNCE_MS = 8000;

/**
 * Makes the local username match the account. Returns true when the account was checked.
 * - Account already has a name on the server: adopt it.
 * - No name yet: the player must choose one. A name typed before this account existed is kept only
 *   as a suggestion (it is NOT registered automatically), so the username screen is shown.
 */
async function syncUsername(uid: string): Promise<boolean> {
  if (!supabase) return false;
  const progress = useProgressStore.getState();
  const client = supabase;
  const { data, error } = await withRetry(
    async () => client.from('profiles').select('username').eq('user_id', uid).maybeSingle(),
    retryOnTransient,
  );
  if (error) return false;
  if (data?.username) {
    progress.setServerUsername(data.username);
    return true;
  }
  if (progress.usernameLocked) progress.releaseUsername();
  return true;
}

async function pullAndMerge(uid: string): Promise<void> {
  if (!supabase) return;
  const client = supabase;
  const { data, error } = await withRetry(
    async () => client.from('cloud_saves').select('data').eq('user_id', uid).maybeSingle(),
    retryOnTransient,
  );
  if (error) return;
  if (data?.data) {
    const local = pickProgress(useProgressStore.getState());
    useProgressStore.getState().applyRemote(mergeProgress(local, sanitizeProgress(data.data)));
  }
}

/** True while the latest local progress has not reached the server (offline, failed or still queued). */
let unsynced = false;
let pushing: Promise<boolean> | null = null;
let pushAgain = false;

async function uploadSave(): Promise<boolean> {
  const client = supabase;
  if (!client) return false;
  const uid = await ensureSession();
  if (!uid) return false;
  const snapshot = pickProgress(useProgressStore.getState());
  // an upsert of the whole save is safe to repeat, so transient failures are retried
  const { error } = await withRetry(
    async () =>
      client.from('cloud_saves').upsert({
        user_id: uid,
        data: snapshot,
        updated_at: new Date().toISOString(),
      }),
    retryOnTransient,
  );
  if (error) console.warn('[cloud] save failed', error.message);
  return !error;
}

/**
 * Uploads the save. Calls made while an upload is running do not start a second request: they are
 * merged into one follow-up upload that runs after the current one, so the server always ends up with
 * the newest state and never receives overlapping writes.
 */
export function pushSave(): Promise<boolean> {
  if (pushing) {
    pushAgain = true;
    return pushing;
  }
  unsynced = true;
  const run = uploadSave()
    .catch((error) => {
      console.warn('[cloud] save error', error);
      return false;
    })
    .then((ok) => {
      if (ok && !pushAgain) unsynced = false;
      return ok;
    })
    .finally(() => {
      pushing = null;
      if (pushAgain) {
        pushAgain = false;
        void pushSave();
      }
    });
  pushing = run;
  return run;
}

/** Quick part: who is this player (username). Needed before choosing the next screen. */
async function syncIdentity(): Promise<{ uid: string | null; confirmed: boolean }> {
  const uid = await ensureSession();
  if (!uid) return { uid: null, confirmed: false };
  return { uid, confirmed: await syncUsername(uid) };
}

/** Slow part: merge and upload the save. Runs in the background after the player is routed. */
async function syncData(uid: string): Promise<void> {
  await pullAndMerge(uid);
  // server trophies win over anything merged from a save
  await syncTrophies();
  await pushSave();
}

let autoPushInstalled = false;

function installAutoPush(): void {
  if (autoPushInstalled) return;
  autoPushInstalled = true;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let last = JSON.stringify(pickProgress(useProgressStore.getState()));
  useProgressStore.subscribe((state) => {
    const snapshot = JSON.stringify(pickProgress(state));
    if (snapshot === last) return;
    last = snapshot;
    unsynced = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pushSave(), PUSH_DEBOUNCE_MS);
  });
  // Coming back to the app (or back online) is the moment to upload changes that failed or were made
  // while offline.
  AppState.addEventListener('change', (state) => {
    if (state === 'active' && unsynced && !pushing) void pushSave();
  });
}

/**
 * Syncs the signed-in account: checks the username, merges the cloud save and uploads it, then keeps
 * uploading changes (debounced). Does nothing without a session. Called at app start and right
 * after sign-in. Resolves to true when the account's username was confirmed with the server.
 */
export async function syncAccount(options?: { identityTimeoutMs?: number }): Promise<boolean> {
  if (!isBackendConfigured) {
    useSyncStatus.setState({ done: true });
    return false;
  }
  const timeoutMs = options?.identityTimeoutMs ?? IDENTITY_TIMEOUT_MS;
  let uid: string | null = null;
  let confirmed = false;
  try {
    const res = await Promise.race([
      syncIdentity(),
      new Promise<{ uid: null; confirmed: false }>((resolve) =>
        setTimeout(() => resolve({ uid: null, confirmed: false }), timeoutMs),
      ),
    ]);
    uid = res.uid;
    confirmed = res.confirmed;
  } catch (error) {
    console.warn('[cloud] identity sync failed', error);
  } finally {
    useSyncStatus.setState({ done: true });
  }
  const id = uid ?? (await ensureSession());
  if (id) {
    installAutoPush();
    void syncData(id).catch((error) => console.warn('[cloud] data sync failed', error));
  }
  return confirmed;
}

export const startCloudSync = syncAccount;
