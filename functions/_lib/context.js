import { getTodayCase, getCaseById } from '../../src/jury/cases.js';

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getDayKey(date = new Date()) {
  const parts = dayFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function getContext(date = new Date(), customCaseId = null) {
  const caseItem = customCaseId ? getCaseById(customCaseId) : getTodayCase(date);
  return {
    day: getDayKey(date),
    caseItem,
  };
}
