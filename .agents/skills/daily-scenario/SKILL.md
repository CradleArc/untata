---
name: daily-scenario
description: Use when creating, proposing, localizing, or publishing a daily relationship scenario (case) for Untata across en, zh, zh-TW, and ja
---

# Daily Scenario (Untata)

## Overview

Create and publish Untata's daily "Relationship Consensus Mirror" prompt (`CASES_SEED` in `src/jury/cases.js`). Every issue shares one `id`, `caseNumber`, and `date` (Asia/Shanghai), while `category` and `question` diverge by culture instead of literal translation.

## Non-Negotiable Rules

- **Zero Emoji** in questions, titles, or metadata.
- **Compliance**: Never use medical, health, therapy, healing, clinical, or diagnosis wording in any language (`医疗`、`健康`、`疗愈`、`心理诊断`、`临床`, therapy, mental health, diagnosis, etc.).
- **All 4 locales required**: `en`, `zh`, `zh-TW`, `ja` — never omit a key.
- **Open-ended quote prompt**: Ask for a real line/phrase people have heard or said. Do NOT add `options: [A, B]`; `enrichCase()` in `src/jury/cases.js` binds each locale's quote pool automatically from `getCategoryOptions(locCategory, lang)`.
- **Cultural divergence, not literal translation**:
  - `zh` / `zh-TW`: Instant-messaging boundaries, subtle distancing, emotional withdrawal, unspoken subtext. (`zh-TW` must use natural Taiwanese phrasing and punctuation, not mechanical conversion.)
  - `en`: Talking stage, situationship, DTR avoidance, mixed signals, soft-ghosting.
  - `ja`: Reading the air (空気を読む), 自然消滅 / フェードアウト, 建前 vs 本音.

## Categories

Only these 3 IDs from `src/jury/categories.js` are valid for `category` and `locales[lang].category`:

- `ex` — Ex / Past relationship
- `crush` — Situationship / Ambiguity
- `conflict` — Cold war / Distancing

## Case Schema (`src/jury/cases.js`)

Validated by `validateCase()` in `src/jury/modules/schema.js`:

```js
{
  id: 'case-YYYY-MM-DD',        // kebab-case matching ^[a-z0-9-]+$
  caseNumber: '025',            // zero-padded 3-digit string, next after latest
  category: 'conflict',         // default fallback: 'ex' | 'crush' | 'conflict'
  date: 'YYYY-MM-DD',           // Asia/Shanghai publish date
  time: '12:00',
  locales: {
    zh: { category: 'conflict', question: '...' },
    'zh-TW': { category: 'conflict', question: '...' },
    en: { category: 'crush', question: '...' },
    ja: { category: 'ex', question: '...' },
  },
}
```

## Workflow

1. **Search the latest real-world stories first**: Use `search_web` with the **current month and year** (e.g., `YYYY年MM月` / `Month YYYY`) to find concrete, genuinely recent relationship news, viral posts, or social debates from the **past few weeks** across Chinese (小红书/微博/恋综), English (Reddit/TikTok), and Japanese (X/SNS) communities — never recycle old 1–2 year old memes as current events. Also read the top of `CASES_SEED` in `src/jury/cases.js` to get the latest `caseNumber`, `date`, and recent topics to avoid duplicates.
2. **Share stories with dates & confirm direction**: Present 2–3 recent stories with their actual dates/sources and brief context to the user first so they can pick the story/angle with the strongest emotional resonance.
3. **Propose 4-locale copy**: Based on the chosen story/angle, present the candidate case with all 4 locales (`zh`, `zh-TW`, `en`, `ja`) and each locale's `category` (`ex` | `crush` | `conflict`). Wait for confirmation or edits.
4. **Update `src/jury/cases.js`**: Prepend the approved case object to the top of `CASES_SEED`.
5. **Verify build**: Run `npm run build` and confirm zero errors.
6. **Publish (only when requested)**:
   - Sync to Cloudflare D1 `cases` table (`id, case_number, category, publish_date, time, data, created_at`) via `POST /api/cases` or `npx wrangler d1 execute untata --remote --command="..." --yes`.
   - Deploy with `npm run deploy`.
   - Verify `https://untata.reheart.fun/api/cases` returns the new case.
