import { create } from 'zustand';
import { ensureSession, isBackendConfigured, supabase } from '../api/supabase';
import { pickProgress, useProgressStore } from '../store/progressStore';
import { mergeProgress } from './progressMerge';
import { sanitizeProgress } from './storageService';
import { parseClaimResponse } from './usernameService';

/** True once the startup sync finished (or was skipped / timed out), so routing can proceed. */
export const useSyncStatus = create<{ done: boolean }>(() => ({ done: !isBackendConfigured }));

/** Max time the app waits for the username check before continuing (rest syncs in background). */
const IDENTITY_TIMEOUT_MS = 2500;
const PUSH_DEBOUNCE_MS = 8000;

async function syncUsername(uid: string): Promise<void> {
  if (!supabase) return;
  const progress = useProgressStore.getState();
  const { data, error } = await supabase
    .from('profiles')
    .select('username')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) return;
  if (data?.username) {
    progress.setServerUsername(data.username);
    return;
  }
  if (progress.usernameLocked) {
    // This device chose a name before online accounts existed: try to register it now.
    const { data: res, error: rpcError } = await supabase.rpc('claim_username', {
      p_username: progress.playerName,
    });
    if (rpcError) return;
    const claim = parseClaimResponse(res);
    if (claim.ok) progress.setServerUsername(claim.username);
    else if (claim.error === 'taken' || claim.error === 'reserved' || claim.error === 'chars') {
      progress.releaseUsername();
    }
  }
}

async function pullAndMerge(uid: string): Promise<void> {
  if (!supabase) return;
  const { data, error } = await supabase
    .from('cloud_saves')
    .select('data')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) return;
  if (data?.data) {
    const local = pickProgress(useProgressStore.getState());
    useProgressStore.getState().applyRemote(mergeProgress(local, sanitizeProgress(data.data)));
  }
}

export async function pushSave(): Promise<boolean> {
  if (!supabase) return false;
  const uid = await ensureSession();
  if (!uid) return false;
  const { error } = await supabase.from('cloud_saves').upsert({
    user_id: uid,
    data: pickProgress(useProgressStore.getState()),
    updated_at: new Date().toISOString(),
  });
  if (error) console.warn('[cloud] save failed', error.message);
  return !error;
}

/** Quick part: who is this player (username). Needed before choosing the next screen. */
async function syncIdentity(): Promise<string | null> {
  const uid = await ensureSession();
  if (uid) await syncUsername(uid);
  return uid;
}

/** Slow part: merge and upload the save. Runs in the background after the player is routed. */
async function syncData(uid: string): Promise<void> {
  await pullAndMerge(uid);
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
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void pushSave(), PUSH_DEBOUNCE_MS);
  });
}

/**
 * Syncs the signed-in account: registers/loads the username, merges the cloud save and
 * uploads it, then keeps uploading changes (debounced). Does nothing without a session.
 * Called at app start and right after a successful sign-in.
 */
export async function syncAccount(): Promise<void> {
  if (!isBackendConfigured) {
    useSyncStatus.setState({ done: true });
    return;
  }
  let uid: string | null = null;
  try {
    uid = await Promise.race([
      syncIdentity(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), IDENTITY_TIMEOUT_MS)),
    ]);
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
}

export const startCloudSync = syncAccount;
