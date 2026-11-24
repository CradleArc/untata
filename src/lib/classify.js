import { CATEGORIES_BY_LANG } from '../jury/categories.js';
import taxonomy from './taxonomy.json';

const LOCALES = ['en', 'zh', 'zh-TW', 'ja'];
const MIN_SCORE = 0.62;

function stripQuotes(value) {
  return String(value || '').replace(/[“”"'‘’「」『』]/g, '');
}

function normalize(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s“”"'‘’「」『』（）()【】[\]{}<>《》，,。.!！?？、；;：:·…—–\-_/\\|]+/g, '');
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

function scoreAlias(text, alias) {
  if (!alias) return 0;
  if (text === alias) return 1;

  if (alias.length >= 3 && text.includes(alias)) {
    return 0.78 + 0.17 * (alias.length / text.length);
  }
  if (text.length >= 2 && alias.includes(text) && text.length + 2 >= alias.length) {
    return 0.72 + 0.17 * (text.length / alias.length);
  }

  const dice = diceCoefficient(text, alias);
  return dice >= 0.55 ? dice * 0.85 : 0;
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

      candidates.push({
        id: `${categoryId}:${optionId}`,
        kind: 'category_option',
        categoryId,
        optionId,
        labels,
        aliases: [...aliases],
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
      aliases: [...aliases],
    });
  }

  return candidates;
}

const CANDIDATES = buildCandidates();

/**
 * 自由原话 → 最接近的分类。
 * 优先匹配当期大类（前任 / 暧昧 / 冷战）的通用语义选项，再匹配通用分类词；低置信度返回 null，归入“其他”。
 */
export function classify(text, { locale = 'en', caseId = null, category = null } = {}) {
  const source = normalize(text);
  if (!source) return null;

  let best = null;

  for (const candidate of CANDIDATES) {
    let score = 0;
    for (const alias of candidate.aliases) {
      const normalized = normalize(alias);
      if (!normalized) continue;
      const next = scoreAlias(source, normalized);
      if (next > score) score = next;
    }

    if (candidate.kind === 'category_option') {
      if (category && candidate.categoryId === category) {
        if (score >= 0.7) score = Math.max(score, 0.95);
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
