import { context, reddit, redis } from '@devvit/web/server';
import casesData from '../../../data/cases.json';
import type { DailyCase } from '../../shared/types';

const cases = casesData as DailyCase[];

export async function createPost(): Promise<{ id: string }> {
  if (!cases.length) throw new Error('No cases configured');

  const date = new Date().toISOString().slice(0, 10);
  const dayIndex = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 86400000);
  const item = cases[dayIndex % cases.length];
  if (!item) throw new Error('No case for today');

  const key = `posted:${context.subredditName}:${date}`;
  const existing = await redis.get(key);
  if (existing) return { id: existing };

  const post = await reddit.submitCustomPost({
    title: item.locales.en.title,
    entry: 'default',
    postData: { day: date, caseId: item.id }
  });
  await redis.set(key, post.id);
  return { id: post.id };
}
