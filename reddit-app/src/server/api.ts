import { Hono } from 'hono';
import { context, redis } from '@devvit/web/server';
import { submitHandler, tallyHandler } from './routes';
import type { GuessTier, Locale } from '../shared/types';

export const api = new Hono();

api.get('/health', (c) => c.json({ ok: true }));

api.post('/submit', async (c) => {
  const userId = context.userId;
  if (!userId) return c.json({ error: 'Reddit account required' }, 401);

  const body = await c.req.json<{
    day: string;
    caseId: string;
    locale: Locale;
    text: string;
    guess: GuessTier;
  }>();
  const postData = (context.postData ?? {}) as Record<string, string>;

  const result = await submitHandler(redis, {
    day: postData.day ?? body.day,
    caseId: postData.caseId ?? body.caseId,
    userId,
    username: context.username ?? undefined,
    locale: body.locale,
    text: body.text,
    guess: body.guess
  });
  return c.json(result);
});

api.get('/tally', async (c) => {
  const postData = (context.postData ?? {}) as Record<string, string>;
  const day = postData.day ?? c.req.query('day') ?? '';
  const caseId = postData.caseId ?? c.req.query('caseId') ?? '';
  return c.json(await tallyHandler(redis, day, caseId, context.userId ?? undefined));
});
