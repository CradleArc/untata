import { useCallback, useRef, useState } from 'react';
import { classify } from '../../lib/classify.js';
import { nominateLine, submitVote } from '../../lib/api.js';
import { getOrCreateVoterId } from '../modules/storage.js';
import { stripQuotes } from '../modules/stage-helpers.js';

const HEAL_DURATION_MS = 680;

/**
 * 作答提交与推荐 Hook：
 * 提交瞬间并发发起接口请求与碎镜合拢过渡，两者均完成后切入结果态。
 */
export function useVoteSubmission({
  caseItem,
  lang,
  localeOptions,
  onStageChange,
  commitServerTally,
}) {
  const [answer, setAnswer] = useState(null);
  const [submitState, setSubmitState] = useState('idle');
  const [nominated, setNominated] = useState(false);

  const requestSeq = useRef(0);
  const voterIdRef = useRef(null);

  const ensureVoterId = useCallback(() => {
    if (!voterIdRef.current) {
      voterIdRef.current = getOrCreateVoterId();
    }
    return voterIdRef.current;
  }, []);

  const submitAnswer = useCallback(
    (rawText) => {
      const text = String(rawText || '').trim();
      if (!text) return false;

      const requestId = ++requestSeq.current;
      const exactOption = localeOptions.find((opt) => stripQuotes(opt.text) === text);

      let payload;
      if (exactOption) {
        payload = {
          id: exactOption.id,
          bucketId: exactOption.id,
          text: exactOption.text,
        };
      } else {
        const match = classify(text, {
          locale: lang,
          caseId: caseItem.id,
          category: caseItem.category,
        });
        const nextBucket =
          match &&
          (match.caseId === caseItem.id || match.categoryId === caseItem.category) &&
          match.optionId
            ? match.optionId
            : 'custom';
        payload = {
          id: 'custom',
          bucketId: nextBucket,
          text,
          label: match?.label || null,
          confidence: match?.confidence || 0,
        };
      }

      setAnswer(payload);
      onStageChange?.('healing');
      setSubmitState('submitting');

      const voterId = ensureVoterId();
      const healTimer = new Promise((resolve) => setTimeout(resolve, HEAL_DURATION_MS));

      const voteRequest = submitVote({
        caseId: caseItem.id,
        optionId: payload.id,
        voterId,
        text: payload.id === 'custom' ? text : undefined,
        locale: lang,
      })
        .then((data) => {
          if (requestId !== requestSeq.current) return;
          commitServerTally(caseItem.id, lang, data);
          setAnswer({
            ...payload,
            bucketId: data?.bucketId || payload.bucketId,
            lang,
          });
          setSubmitState('ready');
        })
        .catch(() => {
          if (requestId !== requestSeq.current) return;
          setSubmitState('error');
        });

      Promise.all([voteRequest, healTimer]).then(() => {
        if (requestId !== requestSeq.current) return;
        onStageChange?.('result');
      });

      return true;
    },
    [
      caseItem.id,
      caseItem.category,
      lang,
      localeOptions,
      onStageChange,
      commitServerTally,
      ensureVoterId,
    ]
  );

  const nominateAnswer = useCallback(async () => {
    const clean = stripQuotes(answer?.text);
    if (!clean || nominated) return;
    setNominated(true);
    try {
      await nominateLine({
        caseId: caseItem.id,
        text: clean,
        locale: lang,
      });
    } catch {
      // 推荐失败时静默保持克制，不阻塞用户停留在结果态
    }
  }, [answer?.text, caseItem.id, lang, nominated]);

  const resetSubmission = useCallback((nextAnswer = null) => {
    requestSeq.current += 1;
    setAnswer(nextAnswer);
    setSubmitState('idle');
    setNominated(false);
  }, []);

  return {
    answer,
    setAnswer,
    submitState,
    nominated,
    ensureVoterId,
    submitAnswer,
    nominateAnswer,
    resetSubmission,
  };
}
