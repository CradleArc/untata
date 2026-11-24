import { t, LANG_ORDER } from './messages.js';

export { t, LANG_ORDER };

export const DEFAULT_LANG = 'en';

/**
 * 语言 = 一个独立的 URL 段。
 * 英文在根路径，其余各占一段，各自可被索引、可被分享。
 */
export const LOCALES = {
  en: { htmlLang: 'en', label: 'EN', name: 'English', home: '/' },
  zh: { htmlLang: 'zh-Hans', label: '简', name: '简体中文', home: '/zh/' },
  'zh-TW': { htmlLang: 'zh-Hant', label: '繁', name: '繁體中文', home: '/zh-tw/' },
  ja: { htmlLang: 'ja', label: '日', name: '日本語', home: '/ja/' },
};

export function localeOf(lang) {
  return LOCALES[lang] || LOCALES[DEFAULT_LANG];
}

/** 语言切换器的默认目标：各语言首页 */
export function homeLinks() {
  return LANG_ORDER.reduce((acc, code) => {
    acc[code] = LOCALES[code].home;
    return acc;
  }, {});
}

/** 语言切换器的目标：往期列表或指定题目 */
export function casesLinks(caseId = '') {
  const sub = caseId ? `/cases/${caseId}` : '/cases';
  return LANG_ORDER.reduce((acc, code) => {
    const base = LOCALES[code].home.replace(/\/$/, '');
    acc[code] = base ? `${base}${sub}` : sub;
    return acc;
  }, {});
}
