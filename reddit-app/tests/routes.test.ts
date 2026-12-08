import { describe, it, expect } from 'vitest';
import { submitHandler, tallyHandler } from '../src/server/routes';
import type { RedisLike } from '../src/server/store';

function fakeRedis(initial: Record<string, string> = {}): RedisLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    async get(key) { return data.get(key) ?? null; },
    async set(key, value) { data.set(key, value); },
    async incrBy(key, amount) {
      const next = Number(data.get(key) ?? '0') + amount;
      data.set(key, String(next));
      return next;
    },
    async del(key) { data.delete(key); },
    async zAdd() {},
    async zRange() { return []; }
  };
}

describe('routes', () => {
  it('does not store the raw text', async () => {
    const redis = fakeRedis();
    const result = await submitHandler(redis, {
      day: '2026-12-08',
      caseId: 'c1',
      userId: 't2_a',
      locale: 'en',
      text: 'I am swamped at work',
      guess: 'some'
    });
    expect(result.labelId).toBe('topic:busy');
    const stored = [...redis.data.values()].join(' ');
    expect(stored).not.toContain('swamped');
  });

  it('tally hides percentage below ten', async () => {
    const redis = fakeRedis({ 'count:2026-12-08:c1': '9' });
    const result = await tallyHandler(redis, '2026-12-08', 'c1');
    expect(result.revealed).toBe(false);
  });

  it('tally reveals at ten', async () => {
    const redis = fakeRedis({ 'count:2026-12-08:c1': '10' });
    const result = await tallyHandler(redis, '2026-12-08', 'c1');
    expect(result.revealed).toBe(true);
  });
});
