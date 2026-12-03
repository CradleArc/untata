export const CONSENSUS_TOP_LIMIT = 6;

export const NUMBER_LOCALE = {
  en: 'en-US',
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  ja: 'ja-JP',
};

export const QUOTE_MARKS = {
  en: ['“', '”'],
  zh: ['“', '”'],
  'zh-TW': ['「', '」'],
  ja: ['「', '」'],
};

const CJK_LANGS = new Set(['zh', 'zh-TW', 'ja']);

export function stripQuotes(str) {
  return String(str || '').replace(/[“”"'‘’「」『』]/g, '').trim();
}

/**
 * CJK 标题的呼吸断行：在中部附近的标点处切开，避免把“微信”这类词拆到两行。
 * 只在断点位于 32%–68% 区间时生效，其余交给浏览器自动换行。
 */
export function splitCjkHeading(text, lang) {
  if (!CJK_LANGS.has(lang)) return null;
  const chars = Array.from(String(text || ''));
  if (chars.length < 14) return null;

  const punctuation = new Set(['，', '、', '；', '：']);
  const candidates = [];
  chars.forEach((char, index) => {
    if (punctuation.has(char)) candidates.push(index);
  });
  if (!candidates.length) return null;

  const middle = (chars.length - 1) / 2;
  const best = candidates.reduce((closest, index) =>
    Math.abs(index - middle) < Math.abs(closest - middle) ? index : closest
  );
  const ratio = (best + 1) / chars.length;
  if (ratio < 0.32 || ratio > 0.68) return null;
  if (best + 1 > 12) return null;

  return [chars.slice(0, best + 1).join(''), chars.slice(best + 1).join('')];
}
