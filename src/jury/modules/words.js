import taxonomy from '../../lib/taxonomy.json';
import { hashString, mulberry32 } from './crowd-math.js';

const DEFAULT_LOCALE = 'en';

const QUOTES = /[“”"'‘’「」『』]/g;

function normalize(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s“”"'‘’「」『』（）()【】[\]{}<>《》，,。.!！?？、；;：:·…—–\-_/\\|]+/g, '');
}

function stripQuotes(value) {
  return String(value || '').replace(QUOTES, '');
}

function bigrams(value) {
  const set = new Set();
  for (let i = 0; i < value.length - 1; i += 1) set.add(value.slice(i, i + 2));
  return set;
}

function diceCoefficient(a, b) {
  if (a.length < 2 || b.length < 2) return 0;
  const left = bigrams(a);
  const right = bigrams(b);
  if (!left.size || !right.size) return 0;
  let overlap = 0;
  for (const gram of left) {
    if (right.has(gram)) overlap += 1;
  }
  return (2 * overlap) / (left.size + right.size);
}

function scoreAlias(text, alias) {
  if (!text || !alias) return 0;
  if (text === alias) return 1;
  if (alias.length >= 2 && text.includes(alias)) {
    return 0.9 + 0.1 * (alias.length / Math.max(alias.length, text.length));
  }
  if (text.length >= 2 && alias.includes(text)) {
    return 0.72 + 0.18 * (text.length / alias.length);
  }
  const score = diceCoefficient(text, alias);
  return score >= 0.56 ? score * 0.82 : 0;
}

function fitWord(value, lang) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const max = lang === 'en' ? 34 : 18;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function uniqueWords(values, lang) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    const text = fitWord(value, lang);
    const key = normalize(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

function optionOf(locale, id) {
  return locale.options.find((option) => option.id === id);
}

/**
 * 把隐藏分类词变成这片场里的词。
 * 选项本身是第一层词；taxonomy 的标签与别名按语义靠近选项，
 * 如果靠不上，就沉到“其他”的边缘。这里不伪造票数，只组织语言。
 */
export function buildLexicon(caseItem, lang = DEFAULT_LOCALE) {
  const locale = caseItem.locales[lang] || caseItem.locales[DEFAULT_LOCALE];
  const baseIds = caseItem.locales.en.options.map((option) => option.id);
  
  // 提取各选项的原话句子
  const options = baseIds.map((id) => {
    const option = optionOf(locale, id) || optionOf(caseItem.locales.en, id);
    const cleanQuote = stripQuotes(option.text);
    return {
      id,
      tag: option.tag,
      quote: cleanQuote,
      words: uniqueWords([cleanQuote, option.tag].filter(Boolean), lang),
      keywords: [],
    };
  });

  // 常驻背景原话碎片（自然人语共鸣，非冷冰冰的技术分类）
  const HUMAN_WHISPERS = {
    en: [
      "You're too sensitive",
      "I was joking",
      "No one else acts like this",
      "Why are you so hard to talk to?",
      "Left on read",
      "Whatever you say",
      "I'm just tired",
      "Never mind",
      "It's nothing",
      "You're overthinking it"
    ],
    zh: [
      "你太敏感了",
      "我开玩笑的",
      "别人都不会像你这样",
      "随你怎么想",
      "已读不回",
      "我很忙",
      "你想多了",
      "算了",
      "我只是累了",
      "感觉变了"
    ],
    'zh-TW': [
      "你太敏感了",
      "我開玩笑的",
      "別人都沒像你這樣",
      "隨便你怎麼想",
      "已讀不回",
      "我很忙",
      "你想太多了",
      "算了",
      "我只是累了",
      "感覺變了"
    ],
    ja: [
      "気にしすぎじゃない？",
      "冗談だよ",
      "他の人はそんなこと言わないよ",
      "勝手に思えば",
      "既読スルー",
      "忙しい",
      "考えすぎ",
      "もういい",
      "ただ疲れてるだけ",
      "何かが変わった"
    ]
  };

  const whispers = HUMAN_WHISPERS[lang] || HUMAN_WHISPERS.en;
  const otherWords = uniqueWords(whispers, lang);

  return {
    options,
    other: otherWords,
  };
}

function scatterPosition(index, random) {
  const columns = 12;
  const rows = 9;
  const slots = columns * rows;
  const slot = (index * 37) % slots;
  const column = slot % columns;
  const row = Math.floor(slot / columns) % rows;
  const x = ((column + 0.5) / columns) * 100 + (random() - 0.5) * 7;
  const y = 6 + ((row + 0.5) / rows) * 84 + (random() - 0.5) * 7;
  return {
    x: Math.min(98, Math.max(2, x)),
    y: Math.min(94, Math.max(4, y)),
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * 生成背景里的词。答前是散开的，答后按票数比例沉入四个方向。
 * 词的多少跟随选项宽度；刻度仍然负责更细的密度。
 */
export function buildFieldWords({
  lexicon,
  buckets,
  resolved,
  caseItem,
  lang,
  selectedBucketId,
}) {
  const random = mulberry32(
    hashString(`${caseItem.id}:${lang}:${resolved ? 'resolved' : 'open'}:words`)
  );
  const fieldMax = lang === 'en' ? 18 : 9;
  const words = [];
  let index = 0;

  buckets.forEach((bucket, bucketIndex) => {
    const isCustom = bucketIndex === buckets.length - 1;
    const rawPool = isCustom
      ? lexicon.other
      : lexicon.options[bucketIndex]?.words || [];
    const pool = rawPool.filter((word) => word.length <= fieldMax);
    const safePool = pool.length ? pool : [bucket.id];

    const count = resolved
      ? bucket.votes
        ? Math.max(
            1,
            Math.min(
              10,
              Math.round(bucket.width / 2.2),
              safePool.length * 2
            )
          )
        : 0
      : Math.max(4, Math.min(12, safePool.length * 3));

    for (let i = 0; i < count; i += 1) {
      const text = safePool[(i + bucketIndex) % safePool.length];
      const open = scatterPosition(index, random);
      const clearance = Math.min(
        1,
        Math.hypot((open.x - 50) / 50, (open.y - 48) / 52)
      );
      const selected = resolved && bucket.id === selectedBucketId;
      const center = bucket.start + bucket.width / 2;
      const spread = Math.max(1, bucket.width * 0.78);
      const x1 = clamp(
        center + (random() - 0.5) * spread,
        bucket.start + 1.4,
        bucket.start + bucket.width - 1.4
      );
      const y1 =
        count === 1
          ? 48 + (random() - 0.5) * 4
          : 12 + (i / Math.max(1, count - 1)) * 70 + (random() - 0.5) * 3.5;

      words.push({
        key: `${bucket.id}:${i}:${normalize(text)}`,
        text,
        bucket: bucketIndex,
        selected,
        x0: open.x,
        y0: open.y,
        x1,
        y1,
        size0: 9.5 + clearance * 2.2 + random() * 2.2,
        opacity0: 0.03 + clearance * (0.055 + random() * 0.045),
        blur0: 0.15 + (1 - clearance) * 1.2 + random() * 0.5,
        size1: selected ? 10.5 + random() * 3 : 9 + random() * 2.5,
        opacity1: selected ? 0.14 + random() * 0.12 : 0.045 + random() * 0.06,
        blur1: selected ? 0 : 0.3 + random() * 0.9,
        delay: Math.round(random() * 170),
      });
      index += 1;
    }
  });

  return words;
}

export function buildYouWord({ answer, caseItem, lang, buckets, bucketId }) {
  if (!answer || !bucketId) return null;

  const index = buckets.findIndex((bucket) => bucket.id === bucketId);
  if (index < 0) return null;

  const bucket = buckets[index];
  const locale = caseItem.locales[lang] || caseItem.locales[DEFAULT_LOCALE];
  const option = locale.options.find((entry) => entry.id === answer.id);
  const raw = answer.id === 'custom' ? answer.text : option?.text;
  const text = fitWord(raw, lang);
  if (!text) return null;

  return {
    text,
    x: bucket.start + bucket.width / 2,
    y: 82,
  };
}
