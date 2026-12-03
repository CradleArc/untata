import { fetchTally } from '../../lib/api.js';

/**
 * 群体统计的短时缓存
 * - 同一 case + locale 的请求合并，避免快速切换时重复打接口；
 * - 30s 内视为新鲜，直接返回；过期后先展示旧值，再在后台刷新；
 * - 相邻题目预取，让「上一题 / 下一题」在首次访问后即时响应。
 */
const TTL = 30_000;
const cache = new Map();
const inflight = new Map();

const keyOf = (caseId, locale) => `${caseId}::${locale}`;

export function readTallyCache(caseId, locale) {
  if (!caseId) return null;
  const entry = cache.get(keyOf(caseId, locale));
  if (!entry) return null;
  return {
    data: entry.data,
    fresh: Date.now() - entry.at < TTL,
  };
}

export function writeTallyCache(caseId, locale, data) {
  if (!caseId || !data || !data.counts) return;
  cache.set(keyOf(caseId, locale), { data, at: Date.now() });
}

export function loadTallyCached(caseId, locale) {
  const key = keyOf(caseId, locale);
  if (inflight.has(key)) return inflight.get(key);

  const promise = fetchTally(caseId, locale)
    .then((data) => {
      if (!data || !data.counts) throw new Error('INVALID_TALLY');
      writeTallyCache(caseId, locale, data);
      return data;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function prefetchTally(caseId, locale) {
  if (!caseId) return;
  const cached = readTallyCache(caseId, locale);
  if (cached && cached.fresh) return;
  loadTallyCached(caseId, locale).catch(() => {
    // 预取失败不打扰当前页面
  });
}
