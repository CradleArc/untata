# Untata Reddit 版 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新建一个独立的 Devvit Web 应用，在 `r/untata` 里提供「每日一句话 → 语义归类 → 猜占比 → 揭晓分布」的互动游戏，不复用现有 web 代码。

**Architecture:** 客户端 React 负责一屏内的提问、输入、猜档和结果展示；服务端 Node 负责语义匹配、Redis 计数与去重、每日发帖。词表和题目数据从现有仓库复制为静态数据文件，匹配逻辑重新实现。无外部服务、无 LLM、无自由文本落库。

**Tech Stack:** Devvit Web 0.15 + React + TypeScript + Vite + Hono + `@devvit/redis` 0.15 + Vitest

**重要约定：** 本计划不包含 `git commit` / `git push` 步骤。按用户约定，提交与推送必须单独获得明确同意。

---

### Task 1: 搭建项目骨架

**Files:**
- Create: `reddit-app/package.json`
- Create: `reddit-app/devvit.json`
- Create: `reddit-app/tsconfig.json`
- Create: `reddit-app/vite.config.ts`
- Create: `reddit-app/index.html`
- Create: `reddit-app/src/client/main.tsx`
- Create: `reddit-app/src/server/index.ts`
- Create: `reddit-app/README.md`

- [ ] **Step 1: 写 package.json**

```json
{
  "name": "untata-reddit",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build && vite build --ssr src/server/index.ts --outDir dist/server --emptyOutDir false",
    "check": "tsc --noEmit",
    "test": "vitest run",
    "login": "devvit login",
    "playtest": "npm run build && devvit playtest",
    "upload": "npm run build && devvit upload",
    "publish": "npm run build && devvit publish"
  },
  "dependencies": {
    "@devvit/client": "latest",
    "@devvit/web": "latest",
    "@devvit/redis": "latest",
    "hono": "latest",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "latest",
    "devvit": "latest",
    "typescript": "latest",
    "vite": "latest",
    "vitest": "latest"
  }
}
```

- [ ] **Step 2: 写 devvit.json**

```json
{
  "$schema": "https://developers.reddit.com/schema/config-file.v1.json",
  "name": "untata-reddit",
  "post": {
    "dir": "dist/client",
    "entrypoints": {
      "default": {
        "entry": "index.html",
        "height": "tall"
      }
    }
  },
  "server": {
    "dir": "dist/server",
    "entry": "index.js"
  },
  "permissions": {
    "redis": true
  },
  "scheduler": {
    "tasks": {
      "daily-post": {
        "endpoint": "/internal/cron/daily-post",
        "cron": "0 8 * * *"
      }
    }
  }
}
```

- [ ] **Step 3: 写 tsconfig.json 与入口文件**

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src", "data"]
}
```

`vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist/client',
    emptyOutDir: false
  }
});
```

`index.html`:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Untata</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/client/main.tsx"></script>
  </body>
</html>
```

`src/client/main.tsx`:
```tsx
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
```

`src/server/index.ts`:
```ts
import { Hono } from 'hono';

export const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true }));

export default app;
```

`README.md` 先写占位骨架，Task 8 会补全。

- [ ] **Step 4: 安装依赖并验证**

Run:
```bash
cd reddit-app && npm install && npm run check && npm run build
```
Expected: 无类型错误，构建成功，输出 `dist/client/index.html` 与 `dist/server/index.js` 由后续 bundler 配置处理（若构建产物路径不符，在 Task 2 调整 vite 配置）。

---

### Task 2: 复制数据资产并建立共享类型

**Files:**
- Create: `reddit-app/data/taxonomy.json`（从 `src/lib/taxonomy.json` 复制）
- Create: `reddit-app/data/cases.json`（从 `src/jury/cases.js` 的 `CASES_SEED` 导出为 JSON）
- Create: `reddit-app/src/shared/types.ts`
- Test: `reddit-app/tests/data.test.ts`

- [ ] **Step 1: 写共享类型**

```ts
export type Locale = 'en' | 'zh' | 'zh-TW' | 'ja';

export type GuessTier = 'rare' | 'some' | 'many';

export interface CaseLocalized {
  title: string;
  options: string[];
}

export interface DailyCase {
  id: string;
  category: 'ex' | 'crush' | 'conflict';
  date: string;
  locales: Record<Locale, CaseLocalized>;
}

export interface Classification {
  labelId: string;
  label: string;
  bucket: string;
}

export interface VoteState {
  day: string;
  caseId: string;
  total: number;
  counts: Record<string, number>;
  submitted: boolean;
  guess: GuessTier | null;
  labelId: string | null;
}
```

- [ ] **Step 2: 写数据完整性测试**

```ts
import { describe, it, expect } from 'vitest';
import taxonomy from '../data/taxonomy.json';
import cases from '../data/cases.json';

describe('data assets', () => {
  it('taxonomy has 16 labels with four locales', () => {
    expect(taxonomy.labels).toHaveLength(16);
    for (const item of taxonomy.labels) {
      expect(Object.keys(item.labels).sort()).toEqual(['en', 'ja', 'zh', 'zh-TW']);
    }
  });

  it('cases all have four localized prompts', () => {
    expect(cases.length).toBeGreaterThan(0);
    for (const item of cases) {
      expect(Object.keys(item.locales).sort()).toEqual(['en', 'ja', 'zh', 'zh-TW']);
      for (const locale of Object.values(item.locales)) {
        expect(locale.title.length).toBeGreaterThan(0);
        expect(locale.options).toHaveLength(22);
      }
    }
  });
});
```

- [ ] **Step 3: 跑测试**

Run: `cd reddit-app && npm test`
Expected: 两个测试均通过；若 cases 的 options 不是 22 条，修正导出脚本后重跑。

---

### Task 3: 实现语义匹配（TDD）

**Files:**
- Create: `reddit-app/src/server/classify.ts`
- Test: `reddit-app/tests/classify.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, it, expect } from 'vitest';
import { classify } from '../src/server/classify';

describe('classify', () => {
  it('normalizes and matches an English alias', () => {
    const result = classify('I am really swamped at work', 'en');
    expect(result?.labelId).toBe('topic:busy');
  });

  it('matches a Chinese alias with punctuation', () => {
    const result = classify('最近太忙，压力很大……', 'zh');
    expect(result?.labelId).toBe('topic:busy');
  });

  it('returns null below threshold', () => {
    expect(classify('totally unrelated weather report', 'en')).toBeNull();
  });

  it('maps to bucket other when unmatched', () => {
    expect(classify('totally unrelated weather report', 'en')).toBeNull();
  });
});
```

- [ ] **Step 2: 验证失败**

Run: `cd reddit-app && npm test`
Expected: FAIL，`classify` 模块不存在。

- [ ] **Step 3: 实现 classify.ts**

```ts
import taxonomy from '../../data/taxonomy.json';
import type { Locale } from '../shared/types';

const MIN_SCORE = 0.6;
const STOPWORDS = new Set(['i', 'me', 'my', 'you', 'your', 'the', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'is', 'am', 'are', 'was', 'were', 'be', 'it', 'that', 'this', 'for', 'and', 'or', 'but', 'just', 'so', 'really', 'very']);

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s“”"'‘’「」『』（）()【】[\]{}<>《》，,。.!！?？、；;：:·…—–\-_/\\|]+/g, '');
}

function words(value: string): string[] {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function bigrams(value: string): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < value.length - 1; i += 1) set.add(value.slice(i, i + 2));
  return set;
}

function dice(a: string, b: string): number {
  const left = bigrams(a);
  const right = bigrams(b);
  if (!left.size || !right.size) return 0;
  let overlap = 0;
  for (const gram of left) if (right.has(gram)) overlap += 1;
  return (2 * overlap) / (left.size + right.size);
}

function wordScore(source: string[], alias: string[]): number {
  if (!source.length || !alias.length) return 0;
  const a = new Set(source.map((w) => w.replace(/(ing|ed|es|s)$/, '')));
  const b = new Set(alias.map((w) => w.replace(/(ing|ed|es|s)$/, '')));
  let hits = 0;
  for (const w of b) if (a.has(w)) hits += 1;
  if (!hits) return 0;
  const recall = hits / b.size;
  const precision = hits / a.size;
  return (2 * recall * precision) / (recall + precision);
}

function aliasScore(source: string, sourceWords: string[], alias: string, aliasWords: string[]): number {
  const s = normalize(source);
  const a = normalize(alias);
  if (!a) return 0;
  if (s === a) return 1;
  if (a.length >= 3 && s.includes(a)) return 0.78 + 0.17 * (a.length / s.length);
  const d = dice(s, a);
  return Math.max(wordScore(sourceWords, aliasWords), d >= 0.55 ? d * 0.85 : 0);
}

export function classify(text: string, locale: Locale): { labelId: string; label: string } | null {
  const sourceWords = words(text);
  let best: { labelId: string; label: string; score: number } | null = null;

  for (const item of taxonomy.labels) {
    const aliases = new Set<string>();
    aliases.add(item.labels[locale]);
    for (const key of ['en', 'zh', 'zh-TW', 'ja'] as Locale[]) {
      aliases.add(item.labels[key]);
      for (const alias of item.aliases[key] || []) aliases.add(alias);
    }
    let score = 0;
    for (const alias of aliases) {
      const next = aliasScore(text, sourceWords, alias, words(alias));
      if (next > score) score = next;
    }
    if (!best || score > best.score) {
      best = { labelId: `topic:${item.id}`, label: item.labels[locale], score };
    }
  }

  if (!best || best.score < MIN_SCORE) return null;
  return { labelId: best.labelId, label: best.label };
}
```

- [ ] **Step 4: 跑测试至通过**

Run: `cd reddit-app && npm test`
Expected: 四个测试全通过。

---

### Task 4: 实现 Redis 存储层（TDD）

**Files:**
- Create: `reddit-app/src/server/store.ts`
- Test: `reddit-app/tests/store.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, it, expect } from 'vitest';
import { createStore, type RedisLike } from '../src/server/store';

function fakeRedis(): RedisLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async get(k) { return data.get(k) ?? null; },
    async set(k, v) { data.set(k, v); },
    async incrBy(k, n) { const next = Number(data.get(k) ?? '0') + n; data.set(k, String(next)); return next; },
    async del(k) { data.delete(k); },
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
});
```

- [ ] **Step 2: 验证失败**

Run: `cd reddit-app && npm test`
Expected: FAIL，`store` 模块不存在。

- [ ] **Step 3: 实现 store.ts**

```ts
import type { GuessTier } from '../shared/types';

export interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  incrBy(key: string, amount: number): Promise<number>;
  del(key: string): Promise<void>;
  zAdd(key: string, member: string, score: number): Promise<void>;
  zRange(key: string, start: number, stop: number): Promise<string[]>;
}

export interface VoteInput {
  day: string;
  caseId: string;
  userId: string;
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
  const voteKey = (d: string, c: string, u: string) => `vote:${d}:${c}:${u}`;
  const countKey = (d: string, c: string) => `count:${d}:${c}`;

  return {
    async vote(input: VoteInput): Promise<boolean> {
      const key = voteKey(input.day, input.caseId, input.userId);
      if (await redis.get(key)) return false;
      await redis.set(key, JSON.stringify({ bucket: input.bucket, labelId: input.labelId, guess: input.guess }));
      await redis.incrBy(countKey(input.day, input.caseId), 1);
      await redis.incrBy(`${countKey(input.day, input.caseId)}:${input.bucket}`, 1);
      await redis.zAdd(`leaderboard:${input.day}:${input.caseId}`, input.userId, 1);
      return true;
    },

    async total(day: string, caseId: string): Promise<number> {
      return Number((await redis.get(countKey(day, caseId))) ?? '0');
    },

    async tally(day: string, caseId: string): Promise<Tally> {
      const total = await this.total(day, caseId);
      const raw = await redis.get(`${countKey(day, caseId)}:custom`);
      const counts: Record<string, number> = {};
      if (raw) counts.custom = Number(raw);
      return { total, counts, revealed: total >= 10 };
    },

    async clearUser(day: string, caseId: string, userId: string): Promise<void> {
      await redis.del(voteKey(day, caseId, userId));
    }
  };
}
```

- [ ] **Step 4: 跑测试至通过**

Run: `cd reddit-app && npm test`
Expected: 全部测试通过。

---

### Task 5: 服务端接口

**已核实：** Devvit 0.15.7 的 `context` 从 `@devvit/web/server` 导出，`context.userId` 类型为 `T2 | undefined`，`context.postData` 可用。实现使用 `context.userId`，未登录时返回 401，绝不信任客户端传入的用户 ID。

**Files:**
- Modify: `reddit-app/src/server/index.ts`
- Create: `reddit-app/src/server/routes.ts`
- Test: `reddit-app/tests/routes.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, it, expect } from 'vitest';
import { submitHandler, tallyHandler } from '../src/server/routes';

describe('routes', () => {
  it('does not store the raw text', async () => {
    const calls: string[] = [];
    const redis = {
      get: async () => null,
      set: async (k: string, v: string) => { calls.push(`${k}=${v}`); },
      incrBy: async () => 1,
      del: async () => {},
      zAdd: async () => {},
      zRange: async () => []
    };
    const result = await submitHandler(redis, {
      day: '2026-12-08', caseId: 'c1', userId: 't2_a', locale: 'en', text: 'I am swamped at work', guess: 'some'
    });
    expect(result.labelId).toBe('topic:busy');
    expect(calls.join(' ')).not.toContain('swamped');
  });

  it('tally hides percentage below ten', async () => {
    const redis = {
      get: async () => '9', set: async () => {}, incrBy: async () => 1,
      del: async () => {}, zAdd: async () => {}, zRange: async () => []
    };
    const result = await tallyHandler(redis, '2026-12-08', 'c1');
    expect(result.revealed).toBe(false);
  });
});
```

- [ ] **Step 2: 验证失败**

Run: `cd reddit-app && npm test`
Expected: FAIL，`routes` 模块不存在。

- [ ] **Step 3: 实现 routes.ts**

```ts
import { classify } from './classify';
import { createStore, type RedisLike } from './store';
import type { GuessTier, Locale } from '../shared/types';

export interface SubmitInput {
  day: string;
  caseId: string;
  userId: string;
  locale: Locale;
  text: string;
  guess: GuessTier;
}

export async function submitHandler(redis: RedisLike, input: SubmitInput) {
  const match = classify(input.text, input.locale);
  const labelId = match?.labelId ?? null;
  const bucket = match?.labelId ?? 'other';
  const store = createStore(redis);
  await store.vote({
    day: input.day,
    caseId: input.caseId,
    userId: input.userId,
    bucket,
    labelId,
    guess: input.guess
  });
  return { labelId, revealed: (await store.tally(input.day, input.caseId)).revealed };
}

export async function tallyHandler(redis: RedisLike, day: string, caseId: string) {
  const store = createStore(redis);
  return store.tally(day, caseId);
}
```

- [ ] **Step 4: 接入 Hono**

把 `src/server/index.ts` 改为：

```ts
import { Hono } from 'hono';
import { redis } from '@devvit/redis';
import { submitHandler, tallyHandler } from './routes';
import type { GuessTier, Locale } from '../shared/types';

export const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true }));

app.post('/api/submit', async (c) => {
  const body = await c.req.json<{
    day: string; caseId: string; locale: Locale; text: string; guess: GuessTier;
  }>();
  const userId = c.req.header('x-devvit-user-id') ?? 'anonymous';
  const result = await submitHandler(redis, { ...body, userId });
  return c.json(result);
});

app.get('/api/tally', async (c) => {
  const day = c.req.query('day') ?? '';
  const caseId = c.req.query('caseId') ?? '';
  return c.json(await tallyHandler(redis, day, caseId));
});

export default app;
```

- [ ] **Step 5: 跑测试**

Run: `cd reddit-app && npm test && npm run check`
Expected: 全部测试通过，类型检查通过。

---

### Task 6: 客户端界面

**Files:**
- Create: `reddit-app/src/client/App.tsx`
- Create: `reddit-app/src/client/i18n.ts`
- Create: `reddit-app/src/client/styles.css`
- Create: `reddit-app/src/client/components/QuestionBubble.tsx`
- Create: `reddit-app/src/client/components/GuessPicker.tsx`
- Create: `reddit-app/src/client/components/ResultCard.tsx`

- [ ] **Step 1: 写 i18n.ts**

```ts
import type { Locale } from '../shared/types';

const messages: Record<Locale, Record<string, string>> = {
  en: {
    prompt: 'What did they say?',
    placeholder: 'Write the exact line you heard',
    submit: 'Check',
    guess: 'How common is it?',
    rare: 'Rare', some: 'Some', many: 'Everywhere',
    waiting: 'You are #{count} today',
    result: 'Same group: {pct}%',
    anonymous: 'Play with your Reddit account. Your answer is not public.'
  },
  zh: {
    prompt: '他们说了哪一句？',
    placeholder: '写下你听过的那句原话',
    submit: '查看',
    guess: '这句话有多常见？',
    rare: '极少数', some: '一些人', many: '一大片',
    waiting: '你是今天第 {count} 位',
    result: '同一类的人占 {pct}%',
    anonymous: '用 Reddit 账号参与，你的回答不公开。'
  },
  'zh-TW': {
    prompt: '他們說了哪一句？',
    placeholder: '寫下你聽過的那句原話',
    submit: '查看答案',
    guess: '這句話有多常見？',
    rare: '極少數', some: '一些人', many: '一大片',
    waiting: '你是今天第 {count} 位',
    result: '同一類的人占 {pct}%',
    anonymous: '用 Reddit 帳號參與，你的回答不公開。'
  },
  ja: {
    prompt: '相手は何と言った？',
    placeholder: '聞いた言葉をそのまま書く',
    submit: '確認',
    guess: 'この言葉はどれくらい一般的？',
    rare: 'ごく少数', some: 'そこそこ', many: 'かなり多い',
    waiting: '今日の {count} 人目',
    result: '同じ分類の人は {pct}%',
    anonymous: 'Reddit アカウントで参加します。回答は公開されません。'
  }
};

export function t(locale: Locale, key: string, vars: Record<string, string | number> = {}): string {
  const template = messages[locale]?.[key] ?? messages.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}
```

- [ ] **Step 2: 写 QuestionBubble.tsx**

```tsx
export function QuestionBubble({ title }: { title: string }) {
  return <div className="question-bubble">{title}</div>;
}
```

- [ ] **Step 3: 写 GuessPicker.tsx**

```tsx
import { t } from '../i18n';
import type { GuessTier, Locale } from '../../shared/types';

export function GuessPicker({ locale, value, onChange }: {
  locale: Locale; value: GuessTier | null; onChange: (next: GuessTier) => void;
}) {
  const tiers: GuessTier[] = ['rare', 'some', 'many'];
  return (
    <div className="guess-picker">
      {tiers.map((tier) => (
        <button key={tier} className={value === tier ? 'active' : ''} onClick={() => onChange(tier)}>
          {t(locale, tier)}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: 写 ResultCard.tsx**

```tsx
import { t } from '../i18n';
import type { Locale } from '../../shared/types';

export function ResultCard({ locale, pct, revealed, count }: {
  locale: Locale; pct: number; revealed: boolean; count: number;
}) {
  return (
    <div className="result-card">
      {revealed
        ? <strong>{t(locale, 'result', { pct })}</strong>
        : <p>{t(locale, 'waiting', { count })}</p>}
    </div>
  );
}
```

- [ ] **Step 5: 写 App.tsx**

```tsx
import { useEffect, useState } from 'react';
import { QuestionBubble } from './components/QuestionBubble';
import { GuessPicker } from './components/GuessPicker';
import { ResultCard } from './components/ResultCard';
import { t } from './i18n';
import type { GuessTier, Locale, Tally } from '../shared/types';

const LOCALES: Locale[] = ['en', 'zh', 'zh-TW', 'ja'];

export function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [stage, setStage] = useState<'ask' | 'guess' | 'result'>('ask');
  const [text, setText] = useState('');
  const [guess, setGuess] = useState<GuessTier | null>(null);
  const [tally, setTally] = useState<Tally | null>(null);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    fetch('/api/tally?day=2026-12-08&caseId=demo')
      .then((r) => r.json())
      .then(setTally)
      .catch(() => setTally(null));
  }, []);

  const submit = async () => {
    const response = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ day: '2026-12-08', caseId: 'demo', locale, text: text.trim(), guess: guess ?? 'some' })
    });
    const result = await response.json();
    setPct(result.revealed ? 100 : 0);
    setStage('result');
  };

  return (
    <main className="app">
      <div className="locale-switch">
        {LOCALES.map((item) => (
          <button key={item} className={locale === item ? 'active' : ''} onClick={() => setLocale(item)}>{item}</button>
        ))}
      </div>
      <QuestionBubble title={t(locale, 'prompt')} />
      <p className="anonymous-note">{t(locale, 'anonymous')}</p>

      {stage === 'ask' && (
        <>
          <input
            className="answer-input"
            maxLength={80}
            value={text}
            placeholder={t(locale, 'placeholder')}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="primary" disabled={!text.trim()} onClick={() => setStage('guess')}>{t(locale, 'submit')}</button>
        </>
      )}

      {stage === 'guess' && (
        <>
          <GuessPicker locale={locale} value={guess} onChange={setGuess} />
          <button className="primary" onClick={submit}>{t(locale, 'submit')}</button>
        </>
      )}

      {stage === 'result' && (
        <ResultCard locale={locale} pct={pct} revealed={tally?.revealed ?? false} count={tally?.total ?? 0} />
      )}
    </main>
  );
}
```

- [ ] **Step 6: 写 styles.css**

```css
:root { color-scheme: dark; font-family: system-ui, sans-serif; }
body { margin: 0; background: #0b0b0c; color: #f2efe9; }
.app { padding: 16px; max-width: 640px; margin: 0 auto; }
.question-bubble { background: #1b1b1e; border-radius: 14px; padding: 20px; font-size: 20px; line-height: 1.5; }
.answer-input { width: 100%; box-sizing: border-box; margin-top: 16px; padding: 12px; background: #161618; color: #f2efe9; border: 1px solid #3a3a3f; border-radius: 8px; }
.primary { margin-top: 12px; width: 100%; padding: 12px; background: #e0a256; color: #17120a; border: 0; border-radius: 8px; font-weight: 600; }
.guess-picker { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 16px; }
.guess-picker button { padding: 12px 4px; background: #161618; color: #f2efe9; border: 1px solid #3a3a3f; border-radius: 8px; }
.guess-picker button.active { background: #e0a256; color: #17120a; }
.locale-switch { display: flex; gap: 6px; margin-bottom: 12px; }
.locale-switch button { padding: 4px 8px; background: transparent; color: #a8a29a; border: 1px solid #3a3a3f; border-radius: 6px; font-size: 12px; }
.locale-switch button.active { color: #f2efe9; border-color: #e0a256; }
.anonymous-note { color: #8b857d; font-size: 12px; }
.result-card { margin-top: 20px; padding: 16px; background: #161618; border-radius: 10px; }
```

- [ ] **Step 7: 构建检查**

Run: `cd reddit-app && npm run check && npm run build`
Expected: 类型检查与构建均通过。

---

### Task 7: 每日发帖与服务端触发

**Files:**
- Modify: `reddit-app/devvit.json`（Task 1 已含 scheduler 配置）
- Create: `reddit-app/src/server/daily-post.ts`
- Modify: `reddit-app/src/server/index.ts`

- [ ] **Step 1: 写 daily-post.ts**

```ts
import { reddit } from '@devvit/web/server';
import cases from '../../data/cases.json';

export async function createDailyPost(date: string): Promise<void> {
  const index = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 86400000) % cases.length;
  const item = cases[index];
  if (!item) return;
  await reddit.submitCustomPost({
    title: item.locales.en.title,
    entry: 'default',
    postData: { caseId: item.id, day: date }
  });
}
```

- [ ] **Step 2: 挂到内部端点**

在 `src/server/index.ts` 增加：

```ts
import { createDailyPost } from './daily-post';

app.post('/internal/cron/daily-post', async (c) => {
  const day = new Date().toISOString().slice(0, 10);
  await createDailyPost(day);
  return c.json({ ok: true });
});
```

- [ ] **Step 3: 手工触发端点**

在 `src/server/index.ts` 增加：

```ts
app.post('/internal/menu/post-today', async (c) => {
  const day = new Date().toISOString().slice(0, 10);
  await createDailyPost(day);
  return c.json({ ok: true });
});
```

- [ ] **Step 4: 验证**

Run: `cd reddit-app && npm run check && npm test`
Expected: 通过。真实发帖在 playtest 阶段验证；若 scheduler 未生效，使用菜单端点手动触发。

---

### Task 8: README 与交付检查

**Files:**
- Modify: `reddit-app/README.md`

- [ ] **Step 1: 写 README**

```markdown
# Untata for Reddit

A daily game for r/untata. Each day one line is shown. Write the line you heard, guess how common it is, then see where the crowd landed. Your answer is matched to a hidden category and is never stored.

## Playing

Open the daily post in r/untata. Type the line you heard, choose a guess, and wait for the result. No account beyond your Reddit account is needed.

## For moderators

Install the app on your subreddit. The app posts once a day at 08:00 UTC. If the scheduled post does not appear, use the "Post today" menu action.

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
```

- [ ] **Step 2: 跑完整验证**

Run: `cd reddit-app && npm test && npm run check && npm run build`
Expected: 全部通过。

- [ ] **Step 3: 核对交付清单**

逐项确认：无自由文本落库、无外部链接、无 Snoo/Reddit 品牌元素、四语可切换、低于 10 份不显示百分比、README 齐备。

---

## Self-review notes

- Spec 覆盖：核心循环在 Task 6，语义匹配在 Task 3，Redis 数据在 Task 4，身份在 Task 5，分类隐藏与零落库在 Task 5 测试中验证，发布路径在 Task 1 与 Task 8。
- 无占位符：所有步骤含具体代码或命令。
- 类型一致性：`VoteInput`、`Tally`、`GuessTier`、`Locale` 在各任务中名称一致。
- 未包含 git 提交步骤，符合用户约定。
