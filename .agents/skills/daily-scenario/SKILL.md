---
name: daily-scenario
description: Use when creating, reviewing, localizing, or publishing Untata's daily relationship prompt (one case per day) across en, zh, zh-TW, and ja.
---

# Daily Scenario

## Overview

One case per day. Users type a real line they heard or almost sent; the system maps it to a sub-cluster and mirrors the collective distribution back. The prompt only sets the scene—never offers options or commentary.

## Prompt Craft

- **Single job**: Trigger recall of a real line that fits the input box. A concrete frame, deadpan observation, or moment works better than a survey question; zero narration, explanation, or judgment.
- **Independent cultural rewrite**:
  - `zh`: WeChat boundaries and unspoken subtext.
  - `zh-TW`: Natural Taiwanese phrasing and `「」` punctuation.
  - `en`: Talking stage and undefined relationship tension.
  - `ja`: Reading the air (*kuuki wo yomu*) and slow fade (*shizen shoumetsu*).

## Taxonomy & Schema

Two-layer taxonomy: **scene** (`ex`, `crush`, `conflict`) sets the context; **sub-clusters** classify user input (shared across scenes, never shown as pickable options).

| Scene | Scope |
| --- | --- |
| `ex` | Past relationship, post-breakup, no-contact |
| `crush` | Ambiguity, talking stage |
| `conflict` | Cold war, pulling back |

- Per-locale `category` may differ across languages; never force a literal match.
- Verify expected user inputs are covered by existing sub-clusters before publishing; add missing sub-clusters first if needed.

| Field | Rule |
| --- | --- |
| `id` | `case-YYYY-MM-DD`, matching `date` |
| `date` | Target day in Asia/Shanghai time |
| `category` | Top-level fallback using the most frequent scene across the 4 locales |
| `locales` | `en`, `zh`, `zh-TW`, `ja` — each with `category` and `question` |

## Execution

1. **Audit recent cases**: Read the top entries in the cases file to avoid repeating recent themes or forms.
2. **Gather evidence (`subagent`, read-only research)**: Search recent <=3-week discussions (`zh`: Weibo/Xiaohongshu, `en`: Reddit/TikTok, `ja`: X) with exact URL + publish date, returning verified material and 2–3 candidate angles. Never pad missing trends (especially `ja`) with generic seasonal feelings—state `"not found"` honestly.
3. **Lock angle & draft (`subagent`)**: Main thread picks the angle and verifies sources, then delegates 4-locale drafting with scene selection and sub-cluster coverage check.
4. **Gate with `expression-check`**: Audit all 4 locales before presenting.
5. **Confirm before editing**: Present verified sources (URL + date), 4-locale drafts, and per-locale scenes together; wait for user approval.
6. **Commit & verify**: Prepend to the top of the cases file, manually verify all 4 locales are present (build checks syntax only), and run `npm run build`.
7. **Publish (only when requested)**: Seed the database first, deploy, then verify the record directly in the database (API reads may fall back to local files).
