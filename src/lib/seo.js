import { localeOf, LANG_ORDER } from '../i18n/index.js';

export const SITE = 'https://untata.reheart.fun';

/** 各语言首页的标题与描述 */
export const HOME_META = {
  en: {
    title: 'Untata — The line you heard',
    description:
      'A daily prompt about the lines we hear in relationships. Add the one you remember and see how many others heard it too.',
    keywords:
      'relationship, daily prompt, breakup, mixed signals, cold war, the line you heard, consensus',
  },
  zh: {
    title: 'Untata — 你听过的那句话',
    description: '每天一个话题，关于关系里听过的那句话。写下你的，看看有多少人听过同一句。',
    keywords: '关系,每日话题,分手,断联,暧昧,冷战,听过的话,共识',
  },
  'zh-TW': {
    title: 'Untata — 你聽過的那句話',
    description: '每天一個話題，關於關係裡聽過的那句話。寫下你的，看看有多少人聽過同一句。',
    keywords: '關係,每日話題,分手,斷聯,曖昧,冷戰,聽過的話,共識',
  },
  ja: {
    title: 'Untata — その言葉を、聞いたことがある',
    description:
      '関係の中で交わされる言葉について、毎日ひとつのテーマ。覚えている一言を書いて、同じ言葉を聞いた人がどれくらいいるかを見る。',
    keywords: '関係,毎日のテーマ,別れ,未練,曖昧,冷戦,聞いた言葉,分布',
  },
};

/** 四个语言首页 + x-default */
export function homeAlternates() {
  const list = LANG_ORDER.map((code) => ({
    hreflang: localeOf(code).htmlLang,
    href: `${SITE}${localeOf(code).home}`,
  }));
  list.push({ hreflang: 'x-default', href: `${SITE}/` });
  return list;
}

/** 往期题目列表或单个题目页 alternates */
export function casesAlternates(caseId = '') {
  const sub = caseId ? `/cases/${caseId}` : '/cases';
  const list = LANG_ORDER.map((code) => {
    const base = localeOf(code).home.replace(/\/$/, '');
    const path = base ? `${base}${sub}` : sub;
    return {
      hreflang: localeOf(code).htmlLang,
      href: `${SITE}${path}`,
    };
  });
  list.push({ hreflang: 'x-default', href: `${SITE}${sub}` });
  return list;
}

/** 单句原话长尾页 alternates */
export function linesAlternates(slug = '') {
  const sub = slug ? `/lines/${slug}` : '/lines';
  const list = LANG_ORDER.map((code) => {
    const base = localeOf(code).home.replace(/\/$/, '');
    const path = base ? `${base}${sub}` : sub;
    return {
      hreflang: localeOf(code).htmlLang,
      href: `${SITE}${path}`,
    };
  });
  list.push({ hreflang: 'x-default', href: `${SITE}${sub}` });
  return list;
}
