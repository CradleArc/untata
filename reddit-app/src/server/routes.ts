import { classify } from './classify';
import { createStore, type RedisLike } from './store';
import type { GuessTier, Locale } from '../shared/types';

export interface SubmitInput {
  day: string;
  caseId: string;
  userId: string;
  username?: string;
  locale: Locale;
  text: string;
  guess: GuessTier;
}

function sanitizeText(value: string): string {
  return value
    .replace(/https?:\/\/|www\.|@[a-z0-9_.-]+|\d{6,}/gi, '')
    .trim()
    .slice(0, 80);
}

export async function submitHandler(redis: RedisLike, input: SubmitInput) {
  const text = sanitizeText(input.text);
  const match = text ? classify(text, input.locale) : null;
  const labelId = match?.labelId ?? null;
  const bucket = match?.labelId ?? 'other';
  const store = createStore(redis);

  await store.vote({
    day: input.day,
    caseId: input.caseId,
    userId: input.userId,
    username: input.username,
    bucket,
    labelId,
    guess: input.guess
  });

  const state = await store.tally(input.day, input.caseId);
  const groupCount = await store.bucketCount(input.day, input.caseId, bucket);
  const labelPct = state.total ? Math.round((groupCount / state.total) * 100) : 0;
  return { labelId, total: state.total, revealed: state.revealed, labelPct };
}

export async function tallyHandler(
  redis: RedisLike,
  day: string,
  caseId: string,
  userId?: string
) {
  const store = createStore(redis);
  const tally = await store.tally(day, caseId);
  return {
    ...tally,
    streak: userId ? await store.streak(userId) : 0,
    top: await store.top(day, caseId, 5)
  };
}
