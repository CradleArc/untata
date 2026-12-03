import { useCallback, useEffect, useRef, useState } from 'react';
import { getAllCases } from '../cases.js';
import {
  loadTallyCached,
  prefetchTally,
  readTallyCache,
  writeTallyCache,
} from '../modules/tally-cache.js';

/**
 * 统计取数与缓存 Hook：
 * 仅负责当前题目的统计拉取、缓存读写、乐观更新与邻题预取，不耦合提交流程或 UI 动画。
 */
export function useTally({ caseId, lang, initialCaseId, controlledCaseId, onServerCaseRedirect }) {
  const [tallyData, setTallyData] = useState(null);
  const [sync, setSync] = useState('loading');
  const tallySeq = useRef(0);

  const loadTallyFor = useCallback(
    async (targetCaseId, targetLang) => {
      if (!targetCaseId) return undefined;

      const seq = ++tallySeq.current;
      const cached = readTallyCache(targetCaseId, targetLang);

      if (cached) {
        setTallyData(cached.data);
        setSync('ready');
        if (cached.fresh) return undefined;
      } else {
        setTallyData(null);
        setSync('loading');
      }

      try {
        const data = await loadTallyCached(targetCaseId, targetLang);
        if (seq !== tallySeq.current) return undefined;
        if (!data || !data.counts) throw new Error('INVALID_TALLY');

        if (!initialCaseId && !controlledCaseId && data.caseId && data.caseId !== targetCaseId) {
          onServerCaseRedirect?.(data.caseId);
          return undefined;
        }

        setTallyData(data);
        setSync('ready');
      } catch {
        if (seq !== tallySeq.current) return undefined;
        if (!cached) setSync('error');
      }
      return undefined;
    },
    [initialCaseId, controlledCaseId, onServerCaseRedirect]
  );

  useEffect(() => {
    loadTallyFor(caseId, lang);
  }, [caseId, lang, loadTallyFor]);

  useEffect(() => {
    if (sync !== 'ready') return undefined;

    const connection = typeof navigator !== 'undefined' ? navigator.connection : null;
    if (connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || ''))) {
      return undefined;
    }

    const all = getAllCases();
    if (all.length < 2) return undefined;
    const index = all.findIndex((item) => item.id === caseId);
    if (index < 0) return undefined;

    const neighbors = [
      all[(index + 1) % all.length],
      all[(index - 1 + all.length) % all.length],
    ].filter(
      (item, i, list) =>
        item &&
        item.id !== caseId &&
        list.findIndex((candidate) => candidate.id === item.id) === i
    );

    const timer = setTimeout(() => {
      neighbors.forEach((item) => prefetchTally(item.id, lang));
    }, 600);

    return () => clearTimeout(timer);
  }, [sync, caseId, lang]);

  const resetTallyForCase = useCallback((nextCaseId, targetLang) => {
    const cachedNext = readTallyCache(nextCaseId, targetLang);
    setTallyData(cachedNext?.data || null);
    setSync(cachedNext ? 'ready' : 'loading');
  }, []);

  const commitServerTally = useCallback((targetCaseId, targetLang, data) => {
    if (!data?.counts) return;
    const nextTally = { counts: data.counts, total: data.total };
    tallySeq.current += 1;
    setTallyData(nextTally);
    writeTallyCache(targetCaseId, targetLang, nextTally);
    setSync('ready');
  }, []);

  return {
    tallyData,
    sync,
    resetTallyForCase,
    commitServerTally,
  };
}
