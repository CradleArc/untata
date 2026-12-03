import { CATEGORIES_BY_LANG, CATEGORY_IDS, getCategoryName } from '../jury/categories.js';
import { getAllCases, getTodayCase } from '../jury/cases.js';

/**
 * Returns all canonical line entries across the 3 relationship categories.
 * Each entry has slug `${categoryId}-${optionId}` (66 entries total).
 */
export function getAllLineEntries() {
  const entries = [];
  for (const categoryId of CATEGORY_IDS) {
    const opts = CATEGORIES_BY_LANG.en[categoryId]?.options || [];
    for (const opt of opts) {
      entries.push({
        slug: `${categoryId}-${opt.id}`,
        categoryId,
        optionId: opt.id,
      });
    }
  }
  return entries;
}

/**
 * Resolves localized page data for a single-line SEO page.
 */
export function getLinePageData(slug, lang = 'en') {
  const [categoryId, optionId] = String(slug || '').split('-');
  const tree = CATEGORIES_BY_LANG[lang] || CATEGORIES_BY_LANG.en;
  const cat = tree[categoryId];
  if (!cat) return null;

  const opt = cat.options.find((o) => o.id === optionId);
  if (!opt) return null;

  const categoryName = getCategoryName(categoryId, lang);

  // Pick 6 deterministic sibling lines in the same category for internal linking
  const idx = cat.options.findIndex((o) => o.id === optionId);
  const siblings = [];
  for (let offset = 1; offset <= 6 && offset < cat.options.length; offset += 1) {
    const target = cat.options[(idx + offset) % cat.options.length];
    siblings.push({
      slug: `${categoryId}-${target.id}`,
      text: target.text,
      tag: target.tag,
    });
  }

  // Match to a live case in the same category for direct interactive participation
  const allCases = getAllCases();
  const matchingCase =
    allCases.find((c) => (c.locales?.[lang]?.category || c.category) === categoryId) ||
    allCases.find((c) => c.category === categoryId) ||
    getTodayCase();

  return {
    slug,
    categoryId,
    optionId,
    lineText: opt.text,
    lineTag: opt.tag,
    categoryName,
    relatedLines: siblings,
    matchingCaseId: matchingCase.id,
  };
}
