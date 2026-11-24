import zhEx from './locales/zh/ex.js';
import zhCrush from './locales/zh/crush.js';
import zhConflict from './locales/zh/conflict.js';

import zhTWEx from './locales/zh-TW/ex.js';
import zhTWCrush from './locales/zh-TW/crush.js';
import zhTWConflict from './locales/zh-TW/conflict.js';

import jaEx from './locales/ja/ex.js';
import jaCrush from './locales/ja/crush.js';
import jaConflict from './locales/ja/conflict.js';

import enEx from './locales/en/ex.js';
import enCrush from './locales/en/crush.js';
import enConflict from './locales/en/conflict.js';

export const CATEGORIES_BY_LANG = {
  zh: { ex: zhEx, crush: zhCrush, conflict: zhConflict },
  'zh-TW': { ex: zhTWEx, crush: zhTWCrush, conflict: zhTWConflict },
  ja: { ex: jaEx, crush: jaCrush, conflict: jaConflict },
  en: { ex: enEx, crush: enCrush, conflict: enConflict },
};

export const CATEGORY_IDS = ['ex', 'crush', 'conflict'];

export function isValidCategory(id) {
  return CATEGORY_IDS.includes(id);
}

/**
 * 获取指定语言的全部三大分类对象树
 */
export function getCategories(lang = 'en') {
  return CATEGORIES_BY_LANG[lang] || CATEGORIES_BY_LANG.en;
}

/**
 * 获取指定分类在特定语言下的名称
 */
export function getCategoryName(categoryId, lang = 'en') {
  const tree = getCategories(lang);
  return tree[categoryId]?.name || categoryId;
}

/**
 * 获取指定语言下的三大分类列表（供抽屉、筛选栏使用：[{ id, name }]）
 */
export function getCategoryList(lang = 'en') {
  const tree = getCategories(lang);
  return CATEGORY_IDS.map((id) => ({
    id,
    name: tree[id]?.name || id,
  }));
}

/**
 * 提取指定大类在特定语言下的 options 数组（供渲染与分类器直接使用）
 */
export function getCategoryOptions(categoryId, lang = 'en') {
  const tree = getCategories(lang);
  return tree[categoryId]?.options || tree.conflict.options;
}

/**
 * 提取指定大类在特定语言下的所有 tag 标签数组（供背景词场、标签池直接使用）
 */
export function getCategoryTags(categoryId, lang = 'en') {
  const options = getCategoryOptions(categoryId, lang);
  return options.map((opt) => opt.tag).filter(Boolean);
}

/**
 * 提取指定语言下全部三大分类的所有 tag 标签数组（全库兜底）
 */
export function getAllTags(lang = 'en') {
  const tree = getCategories(lang);
  const tags = [];
  for (const id of CATEGORY_IDS) {
    const opts = tree[id]?.options || [];
    for (const opt of opts) {
      if (opt.tag) tags.push(opt.tag);
    }
  }
  return tags;
}
