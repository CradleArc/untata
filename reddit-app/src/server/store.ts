import type { GuessTier } from '../shared/types';

export interface RedisLike {
  get(key: string): Promise<string | null | undefined>;
  set(key: string, value: string): Promise<unknown>;
  incrBy(key: string, amount: number): Promise<number>;
  del(key: string): Promise<unknown>;
  zAdd(key: string, ...members: Array<{ member: string; score: number }>): Promise<unknown>;
  zRange(key: string, start: number, stop: number): Promise<Array<{ member: string; score: number }>>;
}

export interface VoteInput {
  day: string;
  caseId: string;
  userId: string;
  username?: string;
  bucket: string;
  labelId: string | null;
  guess: GuessTier;
}

export interface Tally {
  total: number;
  counts: Record<string, number>;
  revealed: boolean;
}

export function createStore(redis: RedisLike) {
  const voteKey = (day: string, caseId: string, userId: string) =>
    `vote:${day}:${caseId}:${userId}`;
  const countKey = (day: string, caseId: string) => `count:${day}:${caseId}`;

  async function total(day: string, caseId: string): Promise<number> {
    return Number((await redis.get(countKey(day, caseId))) ?? '0');
  }

  return {
    async vote(input: VoteInput): Promise<boolean> {
      const key = voteKey(input.day, input.caseId, input.userId);
      if (await redis.get(key)) return false;

      await redis.set(
        key,
        JSON.stringify({ bucket: input.bucket, labelId: input.labelId, guess: input.guess })
      );
      await redis.incrBy(countKey(input.day, input.caseId), 1);
      await redis.incrBy(`${countKey(input.day, input.caseId)}:${input.bucket}`, 1);
      await redis.zAdd(`leaderboard:${input.day}:${input.caseId}`, {
        member: input.username ? `u/${input.username}` : input.userId,
        score: 1
      });

      const lastDayKey = `lastDay:${input.userId}`;
      const streakKey = `streak:${input.userId}`;
      const lastDay = await redis.get(lastDayKey);
      const yesterday = new Date(`${input.day}T00:00:00Z`);
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      const nextStreak = lastDay === input.day
        ? Number((await redis.get(streakKey)) ?? '0')
        : lastDay === yesterday.toISOString().slice(0, 10)
          ? Number((await redis.get(streakKey)) ?? '0') + 1
          : 1;
      await redis.set(streakKey, String(nextStreak));
      await redis.set(lastDayKey, input.day);
      return true;
    },

    total,

    async bucketCount(day: string, caseId: string, bucket: string): Promise<number> {
      return Number((await redis.get(`${countKey(day, caseId)}:${bucket}`)) ?? '0');
    },

    async tally(day: string, caseId: string): Promise<Tally> {
      const count = await total(day, caseId);
      const raw = await redis.get(`${countKey(day, caseId)}:custom`);
      const counts: Record<string, number> = {};
      if (raw) counts.custom = Number(raw);
      return { total: count, counts, revealed: count >= 10 };
    },

    async streak(userId: string): Promise<number> {
      return Number((await redis.get(`streak:${userId}`)) ?? '0');
    },

    async top(day: string, caseId: string, limit = 5): Promise<string[]> {
      const rows = await redis.zRange(`leaderboard:${day}:${caseId}`, 0, limit - 1);
      return rows.map((row) => row.member);
    },

    async clearUser(day: string, caseId: string, userId: string): Promise<void> {
      await redis.del(voteKey(day, caseId, userId));
    }
  };
}
