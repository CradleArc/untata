import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { createPost } from '../core/post';

export const cron = new Hono();

cron.post('/daily-post', async (c) => {
  try {
    const post = await createPost();
    return c.json<TriggerResponse>(
      { status: 'success', message: `Post ${post.id} created` },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'Failed to create post' },
      400
    );
  }
});
