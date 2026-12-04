/** pushSave: no overlapping uploads, transient failures are retried, permanent ones are not. */
const mockUpsert = jest.fn();
jest.mock('../src/api/supabase', () => ({
  isBackendConfigured: true,
  ensureSession: jest.fn(async () => 'user-1'),
  supabase: { from: () => ({ upsert: (...args: unknown[]) => mockUpsert(...args) }) },
}));
jest.mock('../src/api/network', () => {
  const real = jest.requireActual<typeof import('../src/api/network')>('../src/api/network');
  const fast: typeof real.withRetry = (operation, shouldRetry, options) =>
    real.withRetry(operation, shouldRetry, { ...options, sleep: async () => undefined });
  return { ...real, withRetry: fast };
});

import { pushSave } from '../src/services/cloudSync';

describe('pushSave', () => {
  beforeEach(() => mockUpsert.mockReset());

  it('merges concurrent calls: one running upload plus at most one follow-up', async () => {
    let finishFirst!: () => void;
    mockUpsert.mockImplementationOnce(
      () => new Promise((resolve) => (finishFirst = () => resolve({ error: null }))),
    );
    mockUpsert.mockResolvedValue({ error: null });
    const calls = [pushSave(), pushSave(), pushSave(), pushSave()];
    await Promise.resolve();
    await Promise.resolve();
    expect(mockUpsert).toHaveBeenCalledTimes(1);
    finishFirst();
    await Promise.all(calls);
    await new Promise((r) => setTimeout(r, 0));
    expect(mockUpsert).toHaveBeenCalledTimes(2);
  });

  it('retries a network failure and reports success', async () => {
    mockUpsert
      .mockResolvedValueOnce({ error: { message: 'Network request failed' } })
      .mockResolvedValueOnce({ error: null });
    await expect(pushSave()).resolves.toBe(true);
    expect(mockUpsert).toHaveBeenCalledTimes(2);
  });

  it('does not retry a rejected save (policy or validation error) and reports failure', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockUpsert.mockResolvedValue({ error: { code: '42501', message: 'invalid save: building' } });
    await expect(pushSave()).resolves.toBe(false);
    expect(mockUpsert).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('gives up after a bounded number of attempts', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockUpsert.mockResolvedValue({ error: { status: 503, message: 'unavailable' } });
    await expect(pushSave()).resolves.toBe(false);
    expect(mockUpsert).toHaveBeenCalledTimes(3);
    warn.mockRestore();
  });
});
