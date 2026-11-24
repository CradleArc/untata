/**
 * Case 数据模型校验器
 * 核心模型：仅保留 问题 (question)、选项 (options)、分类 (category)、期数与日期
 * 彻底移除 12:10 (time) 与 场景描述 (scene)
 */

export const REQUIRED_LOCALES = ['en', 'zh'];

export function validateCase(input) {
  const errors = [];

  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Case payload must be a non-null object.'] };
  }

  if (!input.id || typeof input.id !== 'string' || !/^[a-z0-9-]+$/.test(input.id)) {
    errors.push('id is required (kebab-case string, e.g. "conflict-041").');
  }

  if (input.caseNumber != null && typeof input.caseNumber !== 'number' && typeof input.caseNumber !== 'string') {
    errors.push('caseNumber must be a string or number if provided.');
  }

  if (!input.category || typeof input.category !== 'string') {
    errors.push('category is required (e.g. "conflict", "ex", "crush").');
  }

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.push('date is required in YYYY-MM-DD format.');
  }

  const hasValidQuestion =
    (input.question && typeof input.question === 'object' && input.question.en && input.question.zh) ||
    (input.locales && typeof input.locales === 'object' && input.locales.en?.question && input.locales.zh?.question);

  if (!hasValidQuestion) {
    errors.push('question is required with at least en and zh translations (e.g. question: { en, zh }).');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
