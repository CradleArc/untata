import taxonomy from '../../data/taxonomy.json';
import type { Locale } from '../shared/types';

const MIN_SCORE = 0.6;
const STOPWORDS = new Set([
  'i', 'me', 'my', 'you', 'your', 'the', 'a', 'an', 'to', 'of', 'in', 'on', 'at',
  'is', 'am', 'are', 'was', 'were', 'be', 'it', 'that', 'this', 'for', 'and',
  'or', 'but', 'just', 'so', 'really', 'very'
]);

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
    .filter((word) => word.length >= 2 && !STOPWORDS.has(word));
}

function bigrams(value: string): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < value.length - 1; i += 1) set.add(value.slice(i, i + 2));
  return set;
}

function diceCoefficient(left: string, right: string): number {
  const a = bigrams(left);
  const b = bigrams(right);
  if (!a.size || !b.size) return 0;
  let overlap = 0;
  for (const gram of a) if (b.has(gram)) overlap += 1;
  return (2 * overlap) / (a.size + b.size);
}

function wordOverlapScore(source: string[], alias: string[]): number {
  if (!source.length || !alias.length) return 0;
  const sourceStems = new Set(source.map((word) => word.replace(/(ing|ed|es|s)$/, '')));
  const aliasStems = new Set(alias.map((word) => word.replace(/(ing|ed|es|s)$/, '')));
  let hits = 0;
  for (const word of aliasStems) if (sourceStems.has(word)) hits += 1;
  if (!hits) return 0;
  const recall = hits / aliasStems.size;
  const precision = hits / sourceStems.size;
  return (2 * recall * precision) / (recall + precision);
}

function aliasScore(
  source: string,
  sourceWords: string[],
  alias: string,
  aliasWords: string[]
): number {
  const normalizedSource = normalize(source);
  const normalizedAlias = normalize(alias);
  if (!normalizedAlias) return 0;
  if (normalizedSource === normalizedAlias) return 1;
  if (normalizedAlias.length >= 3 && normalizedSource.includes(normalizedAlias)) {
    return 0.78 + 0.17 * (normalizedAlias.length / normalizedSource.length);
  }
  const dice = diceCoefficient(normalizedSource, normalizedAlias);
  return Math.max(wordOverlapScore(sourceWords, aliasWords), dice >= 0.55 ? dice * 0.85 : 0);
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
