/**
 * Network reliability helpers: request timeouts, bounded retries and request coalescing.
 * Pure TypeScript with no React or store imports, so every service can use it.
 */

export const REQUEST_TIMEOUT_MS = 15000;

/**
 * A fetch that gives up after `timeoutMs`. A signal supplied by the caller is respected too: aborting
 * it aborts the request. The abort surfaces as an AbortError, which `isTransientError` treats as
 * retryable.
 */
export function createTimeoutFetch(
  timeoutMs: number = REQUEST_TIMEOUT_MS,
  baseFetch: typeof fetch = (...args) => fetch(...args),
): typeof fetch {
  return (input, init) => {
    const controller = new AbortController();
    const outer = init?.signal;
    const onOuterAbort = () => controller.abort();
    if (outer) {
      if (outer.aborted) controller.abort();
      else outer.addEventListener('abort', onOuterAbort, { once: true });
    }
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return baseFetch(input, { ...init, signal: controller.signal }).finally(() => {
      clearTimeout(timer);
      outer?.removeEventListener('abort', onOuterAbort);
    });
  };
}

interface ErrorLike {
  name?: unknown;
  message?: unknown;
  status?: unknown;
}

/** True for failures that may succeed on a second try: no connection, timeouts, 408/429/5xx. */
export function isTransientError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const e = error as ErrorLike;
  const status = typeof e.status === 'number' ? e.status : undefined;
  if (status !== undefined)
    return status === 408 || status === 429 || status >= 500 || status === 0;
  if (e.name === 'AbortError') return true;
  const message = typeof e.message === 'string' ? e.message : '';
  return /network request failed|failed to fetch|timed? ?out|aborted|fetch failed/i.test(message);
}

export interface RetryOptions {
  /** Extra attempts after the first one (default 2, so at most 3 tries). */
  retries?: number;
  baseDelayMs?: number;
  /** Upper bound for one wait (default 4000 ms). */
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Runs `operation` and retries it while `shouldRetry` says the outcome was transient. The wait doubles
 * each time (400, 800 ms, ...) and is capped. `shouldRetry` gets either the result or the thrown
 * error. Only use it for requests that are safe to repeat (reads, idempotent upserts).
 * The last result is returned, or the last error is thrown, once the attempts are used up.
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  shouldRetry: (outcome: { result?: T; error?: unknown }) => boolean,
  options: RetryOptions = {},
): Promise<T> {
  const retries = Math.max(0, options.retries ?? 2);
  const base = options.baseDelayMs ?? 400;
  const max = options.maxDelayMs ?? 4000;
  const sleep = options.sleep ?? defaultSleep;
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await operation();
      if (attempt >= retries || !shouldRetry({ result })) return result;
    } catch (error) {
      if (attempt >= retries || !shouldRetry({ error })) throw error;
    }
    await sleep(Math.min(max, base * 2 ** attempt));
  }
}

/** Retry rule for Supabase-style `{ error }` results and thrown network errors. */
export const retryOnTransient = <T extends { error: unknown }>(o: {
  result?: T;
  error?: unknown;
}): boolean =>
  o.error !== undefined ? isTransientError(o.error) : isTransientError(o.result?.error);

/** Shares one in-flight promise per key, so identical concurrent requests hit the network once. */
export function createCoalescer() {
  const inflight = new Map<string, Promise<unknown>>();
  return <T>(key: string, start: () => Promise<T>): Promise<T> => {
    const existing = inflight.get(key);
    if (existing) return existing as Promise<T>;
    const promise = start().finally(() => inflight.delete(key));
    inflight.set(key, promise);
    return promise;
  };
}
