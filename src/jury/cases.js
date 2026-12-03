import {
  CATEGORIES_BY_LANG,
  CATEGORY_IDS,
  isValidCategory,
  getCategories,
  getCategoryName,
  getCategoryList,
  getCategoryOptions,
} from './categories.js';

export {
  CATEGORIES_BY_LANG,
  CATEGORY_IDS,
  isValidCategory,
  getCategories,
  getCategoryName,
  getCategoryList,
  getCategoryOptions,
};

/**
 * 官方预置共识题库（Canonical Consensus Cases Seed）
 * 题目文案采用属性级多语言对象：{ zh, 'zh-TW', ja, en }
 */
export const CASES_SEED = [
  {
    id: 'case-2026-12-02',
    category: 'conflict',
    date: '2026-12-02',
    locales: {
      zh: {
        category: 'conflict',
        question: '说了周末想留给自己，微信上回过来的那一句。',
      },
      'zh-TW': {
        category: 'conflict',
        question: '說好今晚想自己打電動，LINE 跳出來的那句話。',
      },
      en: {
        category: 'conflict',
        question: 'You asked for one night to yourself. The text that came back.',
      },
      ja: {
        category: 'conflict',
        question: '自分の趣味を優先した夜、LINEに返ってきた一言。',
      },
    },
  },
  {
    id: 'case-2026-11-24',
    category: 'conflict',
    date: '2026-11-26',
    locales: {
      zh: {
        category: 'conflict',
        question: '关系里，哪一句话一出来，你就决定退回到“安全距离”了？',
      },
      'zh-TW': {
        category: 'conflict',
        question: '關係裡，哪一句話一出來，你就決定退回到「安全距離」了？',
      },
      en: {
        category: 'crush',
        question: 'What’s the most classic excuse you heard to avoid defining the relationship?',
      },
      ja: {
        category: 'ex',
        question: '関係が自然消滅・フェードアウトする前、最後に送られてきたずるい一言は？',
      },
    },
  },
  {
    id: 'ex-018',
    category: 'ex',
    date: '2026-11-24',
    locales: {
      zh: {
        category: 'ex',
        question: '断联后，对方用来试探你的第一句话，通常是哪一句？',
      },
      'zh-TW': {
        category: 'ex',
        question: '斷聯後，對方用來試探你的第一句話，通常是哪一句？',
      },
      en: {
        category: 'ex',
        question: 'When an ex reaches back out after no-contact, which opening line felt the most calculated?',
      },
      ja: {
        category: 'ex',
        question: '連絡が途絶えた後、元恋人が様子見で送ってきた「ずるい最初の一言」は？',
      },
    },
  },
  {
    id: 'crush-042',
    category: 'crush',
    date: '2026-11-25',
    locales: {
      zh: {
        category: 'crush',
        question: '暧昧期，哪一句话最让人失眠？',
      },
      'zh-TW': {
        category: 'crush',
        question: '曖昧期，哪一句話最讓人失眠？',
      },
      en: {
        category: 'crush',
        question: 'During a talking stage, which line kept you up all night wondering what it meant?',
      },
      ja: {
        category: 'crush',
        question: '曖昧な関係のとき、期待させて眠れなくさせた相手の一言は？',
      },
    },
  },
  {
    id: 'conflict-041',
    category: 'conflict',
    date: '2026-11-27',
    locales: {
      zh: {
        category: 'conflict',
        question: '哪一句话，让你在关系里第一次感到孤立无援？',
      },
      'zh-TW': {
        category: 'conflict',
        question: '哪一句話，讓你在關係裡第一次感到孤立無援？',
      },
      en: {
        category: 'conflict',
        question: 'During the silent treatment, which line made you feel completely isolated?',
      },
      ja: {
        category: 'conflict',
        question: 'すれ違いの中で、関係の終わりを予感させた決定的な一言は？',
      },
    },
  },
];

const DAY_MS = 86_400_000;

// 内存中动态题目注册表（支持从 API / 数据库载入）
let dynamicCases = [];

export function registerDynamicCases(cases) {
  if (Array.isArray(cases) && cases.length > 0) {
    dynamicCases = cases;
  }
}

/**
 * 每日问题轮换。以 Asia/Shanghai 的日历日为准，
 * 保证同一天所有时区的人看到同一个问题。
 */
const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getDayIndex(date = new Date()) {
  const parts = dayFormatter.formatToParts(date);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

export function enrichCase(item) {
  if (!item) return item;
  const defaultCategory = item.category || 'conflict';

  const enrichedLocales = {};
  for (const lang of ['en', 'zh', 'zh-TW', 'ja']) {
    const loc = item.locales?.[lang] || {};
    const questionText =
      loc.question ||
      item.question?.[lang] ||
      item.question?.en ||
      '';

    const locCategory = loc.category || defaultCategory;

    enrichedLocales[lang] = {
      question: questionText,
      category: locCategory,
      options: loc.options || getCategoryOptions(locCategory, lang),
    };
  }

  return {
    ...item,
    category: defaultCategory,
    locales: enrichedLocales,
  };
}

export function getAllCases() {
  const all = [...dynamicCases];
  for (const seed of CASES_SEED) {
    if (!all.some((c) => c.id === seed.id)) {
      all.push(seed);
    }
  }
  return all.map(enrichCase);
}

export function getTodayCase(date = new Date()) {
  const parts = dayFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  const dateKey = `${year}-${month}-${day}`;

  const all = getAllCases();
  const matchedDate = all.find((item) => item.date === dateKey);
  if (matchedDate) return enrichCase(matchedDate);

  return enrichCase(all[getDayIndex(date) % all.length]);
}

export function getCaseById(id) {
  const all = getAllCases();
  const found = all.find((item) => item.id === id);
  return found ? enrichCase(found) : getTodayCase();
}
