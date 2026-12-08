# Untata for Reddit

A daily game for r/untata. Each day one line is shown. Write the line you heard, guess how common it is, then see where the crowd landed. Your answer is matched to a hidden category and is never stored.

## Playing

Open the daily post in r/untata. Type the line you heard, choose a guess, and wait for the result. You need a Reddit account; your answer is not public.

## For moderators

Install the app on your subreddit. The app posts once a day at 08:00 UTC. If the scheduled post does not appear, call `POST /internal/menu/post-today` inside the app.

## Setup

Requires Node 22 and a Devvit account.

    npm install
    npm run login
    npm run playtest

Set your subreddit name when playtest prompts for it.

## Checks

    npm test
    npm run check
    npm run build

## Data

`data/taxonomy.json` and `data/cases.json` are copied from the main Untata project. The taxonomy stays on the server; only the localized prompts and option text are sent to the client.

No answer text is written to Redis. Votes are keyed by Reddit user ID and store only the category, bucket, and guess.
