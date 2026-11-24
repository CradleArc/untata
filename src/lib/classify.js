import { CATEGORIES_BY_LANG } from '../jury/categories.js';
import taxonomy from './taxonomy.json';

const LOCALES = ['en', 'zh', 'zh-TW', 'ja'];
const MIN_SCORE = 0.6;

const EN_STOPWORDS = new Set([
  'i', 'me', 'my', 'you', 'your', 'we', 'our', 'they', 'them',
  'the', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'is', 'am', 'are',
  'was', 'were', 'be', 'it', 'that', 'this', 'for', 'and', 'or', 'but',
  'just', 'so', 'really', 'very', 'like', 'im', 'youre', 'dont', 'didnt',
]);

// 高频口语近义表达补充（提升自由输入命中率，不改变展示文案）
const SEMANTIC_SYNONYMS = {
  'crush:o1': ['go with the flow', 'play it by ear', 'take it slow', '走一步看一步'],
  'crush:o2': ['keep things casual', 'no pressure', '不想改变现状'],
  'crush:o4': ['focus on myself', 'focusing on myself', 'working on myself', 'not ready for a relationship', 'not looking for anything serious', '先搞事业', '没精力谈恋爱'],
  'crush:o6': ['just got off work', 'missed your text', 'crazy busy', '刚才在开会', '刚看到'],
  'crush:o10': ['define the relationship', 'dtr', 'what are we', '我们算什么'],
  'crush:o12': ['just friends', 'friendzone', 'good friend', '普通朋友'],
  'crush:o15': ['like this with everyone', 'treat all my friends', '对谁都这样'],
  'crush:o18': ['no labels', 'put a label on it', 'ruin our friendship', '不想贴标签'],
  'ex:o1': ['u up', 'still up', '睡了么', '还没睡'],
  'ex:o5': ['dreamt about you', 'dreamed about you', '梦见你了'],
  'ex:o9': ['be friends', 'stay friends', '做回朋友'],
  'ex:o14': ['still miss you', 'cant get over you', 'still love you', '还想你', '放不下'],
  'conflict:o1': ['overreacting', 'making a big deal', 'too emotional', '想太多', '玻璃心'],
  'conflict:o4': ['just kidding', 'cant take a joke', '开个玩笑', '开不起玩笑'],
  'conflict:o6': ['leave me alone', 'dont want to talk', '不想说了', '懒得吵'],
  'conflict:o11': ['give me space', 'need some space', 'take a break', '各自冷静', '别烦我'],
  'conflict:o16': ['not even mad', 'nothing is wrong', 'im fine', '我没事', '没生气'],
  'conflict:o22': ['ok', 'okay', 'k', 'whatever', '嗯嗯', '哦'],
};

function stripQuotes(value) {
  return String(value || '').replace(/[“”"'‘’「」『』]/g, '');
}

function normalize(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s“”"'‘’「」『』（）()【】[\]{}<>《》，,。.!！?？、；;：:·…—–\-_/\\|]+/g, '');
}

function tokenizeWords(value) {
  const cleaned = String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
  return cleaned
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !EN_STOPWORDS.has(w));
}

function stemToken(word) {
  return word.replace(/(ing|ed|es|s)$/, '');
}

function wordOverlapScore(sourceWords, aliasWords) {
  if (sourceWords.length === 0 || aliasWords.length === 0) return 0;
  const sourceStems = new Set(sourceWords.map(stemToken));
  const aliasStems = new Set(aliasWords.map(stemToken));
  let hits = 0;
  for (const w of aliasStems) {
    if (sourceStems.has(w)) hits += 1;
  }
  if (hits === 0) return 0;
  const recall = hits / aliasStems.size;
  const precision = hits / sourceStems.size;
  const f1 = (2 * recall * precision) / (recall + precision);
  return recall >= 0.65 ? Math.max(f1 * 0.9, 0.68) : f1 * 0.85;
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
  if (left.size === 0 || right.size === 0) return 0;
  let overlap = 0;
  for (const gram of left) {
    if (right.has(gram)) overlap += 1;
  }
  return (2 * overlap) / (left.size + right.size);
}

function scoreAlias(sourceNorm, aliasNorm, sourceWords, aliasWords) {
  if (!aliasNorm) return 0;
  if (sourceNorm === aliasNorm) return 1;

  if (aliasNorm.length >= 3 && sourceNorm.includes(aliasNorm)) {
    return 0.78 + 0.17 * (aliasNorm.length / sourceNorm.length);
  }
  if (sourceNorm.length >= 2 && aliasNorm.includes(sourceNorm) && sourceNorm.length + 2 >= aliasNorm.length) {
    return 0.72 + 0.17 * (sourceNorm.length / aliasNorm.length);
  }

  const wordScore = wordOverlapScore(sourceWords, aliasWords);
  const dice = diceCoefficient(sourceNorm, aliasNorm);
  const diceScore = dice >= 0.55 ? dice * 0.85 : 0;

  return Math.max(wordScore, diceScore);
}

function buildCandidates() {
  const candidates = [];

  for (const categoryId of ['ex', 'crush', 'conflict']) {
    const primaryOptions = CATEGORIES_BY_LANG.zh?.[categoryId]?.options || [];
    for (const baseOpt of primaryOptions) {
      const optionId = baseOpt.id;
      const labels = {};
      const aliases = new Set();

      for (const locale of LOCALES) {
        const opt = CATEGORIES_BY_LANG[locale]?.[categoryId]?.options?.find((o) => o.id === optionId);
        if (!opt) continue;
        if (opt.tag) {
          labels[locale] = opt.tag;
          aliases.add(opt.tag);
        }
        if (opt.text) {
          aliases.add(stripQuotes(opt.text));
        }
      }

      const key = `${categoryId}:${optionId}`;
      for (const syn of SEMANTIC_SYNONYMS[key] || []) {
        aliases.add(syn);
      }

      candidates.push({
        id: key,
        kind: 'category_option',
        categoryId,
        optionId,
        labels,
        aliases: [...aliases].map((raw) => ({
          norm: normalize(raw),
          words: tokenizeWords(raw),
        })).filter((a) => a.norm),
      });
    }
  }

  for (const item of taxonomy.labels) {
    const aliases = new Set();
    for (const locale of LOCALES) {
      aliases.add(item.labels[locale]);
      for (const alias of item.aliases[locale] || []) aliases.add(alias);
    }
    candidates.push({
      id: `topic:${item.id}`,
      kind: 'taxonomy',
      categoryId: null,
      optionId: null,
      labels: item.labels,
      aliases: [...aliases].map((raw) => ({
        norm: normalize(raw),
        words: tokenizeWords(raw),
      })).filter((a) => a.norm),
    });
  }

  return candidates;
}

const CANDIDATES = buildCandidates();

/**
 * 自由原话 → 最接近的分类。
 * 优先匹配当期大类（前任 / 暧昧 / 冷战）的通用语义选项，支持英文词级匹配与中文二元组；低置信度返回 null，归入“其他”。
 */
export function classify(text, { locale = 'en', caseId = null, category = null } = {}) {
  const sourceNorm = normalize(text);
  if (!sourceNorm) return null;
  const sourceWords = tokenizeWords(text);

  let best = null;

  for (const candidate of CANDIDATES) {
    let score = 0;
    for (const alias of candidate.aliases) {
      const next = scoreAlias(sourceNorm, alias.norm, sourceWords, alias.words);
      if (next > score) score = next;
    }

    if (candidate.kind === 'category_option') {
      if (category && candidate.categoryId === category) {
        if (score >= 0.68) score = Math.max(score, 0.92);
        score = Math.min(1, score + 0.08);
      }
    }

    if (!best || score > best.score) best = { candidate, score };
  }

  if (!best || best.score < MIN_SCORE) return null;

  return {
    labelId: best.candidate.id,
    label: best.candidate.labels[locale] || best.candidate.labels.en || null,
    confidence: Math.round(best.score * 100) / 100,
    categoryId: best.candidate.categoryId,
    caseId,
    optionId: best.candidate.optionId,
    source: best.candidate.kind,
  };
}
