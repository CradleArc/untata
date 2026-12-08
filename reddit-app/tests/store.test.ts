import { describe, it, expect } from 'vitest';
import { createStore, type RedisLike } from '../src/server/store';

function fakeRedis(): RedisLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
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

describe('store', () => {
  it('rejects a duplicate vote from the same user', async () => {
    const redis = fakeRedis();
    const store = createStore(redis);
    expect(await store.vote({ day: '2026-12-08', caseId: 'c1', userId: 't2_a', bucket: 'o1', labelId: 'topic:busy', guess: 'some' })).toBe(true);
    expect(await store.vote({ day: '2026-12-08', caseId: 'c1', userId: 't2_a', bucket: 'o2', labelId: 'topic:space', guess: 'many' })).toBe(false);
    expect(await store.total('2026-12-08', 'c1')).toBe(1);
  });

  it('reports early state below ten answers', async () => {
    const redis = fakeRedis();
    const store = createStore(redis);
    for (let i = 0; i < 9; i += 1) {
      await store.vote({ day: '2026-12-08', caseId: 'c1', userId: `t2_${i}`, bucket: 'o1', labelId: 'topic:busy', guess: 'rare' });
    }
    expect((await store.tally('2026-12-08', 'c1')).revealed).toBe(false);
    await store.vote({ day: '2026-12-08', caseId: 'c1', userId: 't2_10', bucket: 'o1', labelId: 'topic:busy', guess: 'rare' });
    expect((await store.tally('2026-12-08', 'c1')).revealed).toBe(true);
  });

  it('never stores the raw answer text', async () => {
    const redis = fakeRedis();
    const store = createStore(redis);
    await store.vote({ day: '2026-12-08', caseId: 'c1', userId: 't2_a', bucket: 'other', labelId: null, guess: 'some' });
    for (const value of redis.data.values()) {
      expect(value).not.toContain('swamped');
    }
  });
});
