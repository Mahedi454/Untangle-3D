import {
  createCoalescer,
  createTimeoutFetch,
  isTransientError,
  retryOnTransient,
  withRetry,
} from '../src/api/network';

const noSleep = jest.fn(async () => undefined);

describe('isTransientError', () => {
  it('retries connection problems, timeouts, 408, 429 and 5xx', () => {
    expect(isTransientError({ name: 'AbortError' })).toBe(true);
    expect(isTransientError({ message: 'Network request failed' })).toBe(true);
    expect(isTransientError({ message: 'TypeError: Failed to fetch' })).toBe(true);
    for (const status of [0, 408, 429, 500, 503]) expect(isTransientError({ status })).toBe(true);
  });

  it('never retries client errors, policy errors or unknown values', () => {
    for (const status of [400, 401, 403, 404, 409])
      expect(isTransientError({ status })).toBe(false);
    expect(isTransientError({ code: '42501', message: 'permission denied for table' })).toBe(false);
    expect(isTransientError(null)).toBe(false);
    expect(isTransientError('boom')).toBe(false);
  });
});

describe('withRetry', () => {
  beforeEach(() => noSleep.mockClear());

  it('stops after the first success', async () => {
    const op = jest.fn(async () => ({ error: null }));
    await withRetry(op, retryOnTransient, { sleep: noSleep });
    expect(op).toHaveBeenCalledTimes(1);
    expect(noSleep).not.toHaveBeenCalled();
  });

  it('retries a transient failure with a doubling wait and then succeeds', async () => {
    const op = jest
      .fn<Promise<{ error: unknown }>, []>()
      .mockResolvedValueOnce({ error: { message: 'Network request failed' } })
      .mockResolvedValueOnce({ error: { status: 503 } })
      .mockResolvedValueOnce({ error: null });
    const result = await withRetry(op, retryOnTransient, { sleep: noSleep, baseDelayMs: 400 });
    expect(result.error).toBeNull();
    expect(op).toHaveBeenCalledTimes(3);
    expect(noSleep.mock.calls.map((c) => (c as unknown as number[])[0])).toEqual([400, 800]);
  });

  it('is bounded: gives up after retries + 1 attempts and returns the last result', async () => {
    const op = jest.fn(async () => ({ error: { status: 500 } }));
    const result = await withRetry(op, retryOnTransient, { sleep: noSleep, retries: 2 });
    expect(op).toHaveBeenCalledTimes(3);
    expect(result.error).toEqual({ status: 500 });
  });

  it('does not retry a permanent error', async () => {
    const op = jest.fn(async () => ({ error: { code: '42501', message: 'denied' } }));
    await withRetry(op, retryOnTransient, { sleep: noSleep });
    expect(op).toHaveBeenCalledTimes(1);
  });

  it('retries a thrown transient error and rethrows the last one', async () => {
    const op = jest.fn(async () => {
      throw { name: 'AbortError' };
    });
    await expect(withRetry(op, retryOnTransient, { sleep: noSleep, retries: 1 })).rejects.toEqual({
      name: 'AbortError',
    });
    expect(op).toHaveBeenCalledTimes(2);
  });

  it('caps the wait', async () => {
    const op = jest.fn(async () => ({ error: { status: 500 } }));
    await withRetry(op, retryOnTransient, {
      sleep: noSleep,
      retries: 5,
      baseDelayMs: 1000,
      maxDelayMs: 3000,
    });
    expect(Math.max(...noSleep.mock.calls.map((c) => (c as unknown as number[])[0]))).toBe(3000);
  });
});

describe('createTimeoutFetch', () => {
  afterEach(() => jest.useRealTimers());

  it('aborts a request that does not answer in time', async () => {
    jest.useFakeTimers();
    const hang: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject({ name: 'AbortError' }));
      });
    const f = createTimeoutFetch(1000, hang);
    const pending = f('https://x.test');
    const assertion = expect(pending).rejects.toEqual({ name: 'AbortError' });
    jest.advanceTimersByTime(1001);
    await assertion;
  });

  it('passes a fast answer through and clears its timer', async () => {
    jest.useFakeTimers();
    const ok = { status: 200 } as Response;
    const f = createTimeoutFetch(1000, async () => ok);
    await expect(f('https://x.test')).resolves.toBe(ok);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('aborts when the caller aborts', async () => {
    const hang: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject({ name: 'AbortError' }));
      });
    const caller = new AbortController();
    const pending = createTimeoutFetch(60000, hang)('https://x.test', { signal: caller.signal });
    caller.abort();
    await expect(pending).rejects.toEqual({ name: 'AbortError' });
  });
});

describe('createCoalescer', () => {
  it('shares one request per key while it is in flight', async () => {
    const coalesce = createCoalescer();
    let release!: (v: number) => void;
    const start = jest.fn(() => new Promise<number>((r) => (release = r)));
    const a = coalesce('k', start);
    const b = coalesce('k', start);
    const other = coalesce('other', async () => 9);
    expect(start).toHaveBeenCalledTimes(1);
    release(7);
    expect(await a).toBe(7);
    expect(await b).toBe(7);
    expect(await other).toBe(9);
    // finished requests are not cached: the next call starts a new one
    void coalesce('k', start);
    expect(start).toHaveBeenCalledTimes(2);
  });
});
