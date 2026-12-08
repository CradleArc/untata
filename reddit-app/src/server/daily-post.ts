import { reddit } from '@devvit/web/server';
import casesData from '../../data/cases.json';
import type { DailyCase } from '../shared/types';

const cases = casesData as DailyCase[];

export async function createDailyPost(date: string): Promise<void> {
  if (!cases.length) return;

  const dayIndex = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 86400000);
  const item = cases[dayIndex % cases.length];
  if (!item) return;

  await reddit.submitCustomPost({
    title: item.locales.en.title,
    entry: 'default',
    postData: { day: date, caseId: item.id }
  });
}
