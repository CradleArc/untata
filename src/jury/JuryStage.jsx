import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCategoryName, getCategoryTags } from './categories.js';
import { getAllCases, getCaseById, getTodayCase } from './cases.js';
import { classify } from '../lib/classify.js';
import { t } from '../i18n/index.js';
import { readAnswer } from './modules/storage.js';
import {
  CONSENSUS_TOP_LIMIT,
  NUMBER_LOCALE,
  QUOTE_MARKS,
  splitCjkHeading,
  stripQuotes,
} from './modules/stage-helpers.js';
import { useTally } from './hooks/useTally.js';
import { useVoteSubmission } from './hooks/useVoteSubmission.js';
import CrowdCanvas from './components/CrowdCanvas.jsx';
import AskSurface from './components/AskSurface.jsx';
import ResultSurface from './components/ResultSurface.jsx';
import ShareModal from './components/ShareModal.jsx';

/**
 * 连续场域推演舞台 (JuryStage)
 * 仅负责状态编排：连接取数 Hook、提交 Hook、幕前输入与幕后结果视图。
 */
export default function JuryStage({
  lang = 'en',
  initialCaseId,
  activeCaseId: controlledCaseId,
  stage = 'ask',
  onStageChange,
  onSelectCase,
  onOpenArchives,
}) {
  const targetInitialId = controlledCaseId || initialCaseId;
  const [caseItem, setCaseItem] = useState(() =>
    targetInitialId ? getCaseById(targetInitialId) : getTodayCase()
  );
  const setStage = useCallback(
    (nextStage) => {
      if (onStageChange) onStageChange(nextStage);
    },
    [onStageChange]
  );

  const [inputValue, setInputValue] = useState('');
  const [echoedIds, setEchoedIds] = useState(() => new Set());
  const [shareOpen, setShareOpen] = useState(false);

  const headingRef = useRef(null);
  const inputRef = useRef(null);
  const interactedRef = useRef(false);

  const locale = caseItem.locales[lang] || caseItem.locales.en;
  const currentCategoryId = locale.category || caseItem.category;
  const category = getCategoryName(currentCategoryId, lang);
  const currentTags = useMemo(
    () => getCategoryTags(currentCategoryId, lang),
    [currentCategoryId, lang]
  );

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(NUMBER_LOCALE[lang] || 'en-US'),
    [lang]
  );

  const questionParts = useMemo(
    () => splitCjkHeading(locale.question, lang),
    [locale.question, lang]
  );

  const handleServerCaseRedirect = useCallback(
    (nextCaseId) => {
      setCaseItem(getCaseById(nextCaseId));
      if (!interactedRef.current) {
        setStage('ask');
        setInputValue('');
      }
    },
    [setStage]
  );

  const {
    tallyData,
    resetTallyForCase,
    commitServerTally,
  } = useTally({
    caseId: caseItem.id,
    lang,
    initialCaseId,
    controlledCaseId,
    onServerCaseRedirect: handleServerCaseRedirect,
  });

  const {
    answer,
    submitState,
    nominated,
    ensureVoterId,
    submitAnswer,
    nominateAnswer,
    resetSubmission,
  } = useVoteSubmission({
    caseItem,
    lang,
    localeOptions: locale.options,
    onStageChange: setStage,
    commitServerTally,
  });

  useEffect(() => {
    if (controlledCaseId && controlledCaseId !== caseItem.id) {
      const nextCase = getCaseById(controlledCaseId);
      setCaseItem(nextCase);
      interactedRef.current = false;
      setStage('ask');
      resetSubmission(null);
      setInputValue('');
      resetTallyForCase(nextCase.id, lang);
    }
  }, [controlledCaseId, caseItem.id, lang, setStage, resetSubmission, resetTallyForCase]);

  useEffect(() => {
    ensureVoterId();

    try {
      if (typeof window !== 'undefined' && sessionStorage.getItem('untata.lang.switched') === 'true') {
        sessionStorage.removeItem('untata.lang.switched');
      }
    } catch {
      // ignore
    }

    const current = targetInitialId ? getCaseById(targetInitialId) : getTodayCase();
    if (current.id !== caseItem.id) setCaseItem(current);

    const urlStage =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('stage')
        : null;
    if (urlStage === 'result') {
      resetSubmission({ id: 'o1', bucketId: 'o1', text: locale.options[0]?.text || '', lang });
      setStage('result');
    } else {
      resetSubmission(null);
      setStage('ask');
      setInputValue('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, targetInitialId]);

  const tally = useMemo(() => {
    const counts = tallyData?.counts || {};
    const rows = locale.options.map((option) => ({
      ...option,
      votes: counts[option.id] || 0,
    }));

    rows.push({
      id: 'custom',
      tag: t(lang, 'result.other'),
      text: '',
      votes: counts.custom || 0,
    });

    const total = tallyData?.total || 0;

    return {
      total,
      rows: rows.map((row) => ({
        ...row,
        pct: total > 0 ? (row.votes / total) * 100 : 0,
      })),
    };
  }, [tallyData, locale.options, lang]);

  const previewRow = useMemo(() => {
    if (!tally.rows || tally.rows.length === 0) return null;
    return tally.rows.reduce(
      (best, row) => (!best || row.votes > best.votes ? row : best),
      null
    );
  }, [tally.rows]);

  const bucketId = answer?.bucketId || answer?.id || previewRow?.id || null;
  const isCustom = answer ? bucketId === 'custom' : false;
  const matchedOption = useMemo(() => {
    if (!bucketId || !locale?.options) return null;
    return locale.options.find((opt) => opt.id === bucketId) || null;
  }, [bucketId, locale]);
  const matchedTag =
    matchedOption?.tag || (bucketId === 'custom' ? locale.customTag || '其他' : '');
  const selectedRow = tally.rows.find((row) => row.id === bucketId);
  const selectedPct = selectedRow ? Math.round(selectedRow.pct) : 0;
  const quoteMarks = QUOTE_MARKS[lang] || QUOTE_MARKS.en;

  const topRows = useMemo(() => {
    if (!tally.rows || tally.rows.length === 0) return [];
    const otherRows = tally.rows.filter(
      (r) => r.id !== bucketId && Math.round(r.pct) > 0
    );
    const sorted = [...otherRows].sort((a, b) => b.votes - a.votes);
    return sorted.slice(0, Math.max(1, CONSENSUS_TOP_LIMIT - 1));
  }, [tally.rows, bucketId]);

  const satelliteOffsets = useMemo(
    () =>
      topRows.map((_, i) => ({
        x: i % 2 === 0 ? -2 : 2,
        y: i % 3 === 1 ? -2 : 1,
      })),
    [topRows]
  );

  const topTags = useMemo(
    () => topRows.map((r) => r.tag).filter(Boolean),
    [topRows]
  );

  const displayQuote = useMemo(() => {
    let raw = answer?.text;
    if (!raw) {
      const opt = locale.options.find((o) => o.id === bucketId);
      raw = opt?.text || locale.options[0]?.text || '';
    }
    const clean = stripQuotes(raw);
    return clean ? `${quoteMarks[0]}${clean}${quoteMarks[1]}` : '';
  }, [answer?.text, bucketId, locale.options, quoteMarks]);

  const isAsk = stage === 'ask';
  const isHealing = stage === 'healing';
  const isResult = stage === 'result';

  const liveMatchTag = useMemo(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) return '';
    const match = classify(trimmed, {
      locale: lang,
      caseId: caseItem.id,
      category: currentCategoryId,
    });
    return match?.label || '';
  }, [inputValue, lang, caseItem.id, currentCategoryId]);

  const askTotal = tallyData?.total;
  const countLabel =
    askTotal == null
      ? '—'
      : askTotal < 10
        ? t(lang, 'state.early')
        : t(lang, 'ask.count', { count: numberFormatter.format(askTotal) });

  const countNumber =
    askTotal != null && askTotal >= 10 ? numberFormatter.format(askTotal) : null;
  const countNumberIndex =
    countNumber && countLabel.includes(countNumber) ? countLabel.indexOf(countNumber) : -1;

  const isSingleAnswer = tally.total <= 1;
  const isEarlyRoom = tally.total > 1 && tally.total < 10;
  const resultStatement = isSingleAnswer
    ? t(lang, 'result.firstAnswer')
    : isCustom && topRows.length > 0
      ? t(lang, 'result.customLine')
      : isEarlyRoom
        ? t(lang, 'result.earlyInvite', { count: numberFormatter.format(tally.total) })
        : isCustom
          ? t(lang, 'result.customLine')
          : lang === 'zh'
            ? `${selectedPct}% 的人也听到过类似的话`
            : lang === 'zh-TW'
              ? `${selectedPct}% 的人也聽過類似的話`
              : lang === 'ja'
                ? `${selectedPct}% の人も同じ言葉を経験`
                : `${selectedPct}% of people heard a line like this`;

  const handleStepTopic = useCallback(
    (delta) => {
      const all = getAllCases();
      if (!all.length) return;
      const currentIndex = all.findIndex((c) => c.id === caseItem.id);
      const nextIndex =
        currentIndex >= 0 ? (currentIndex + delta + all.length) % all.length : 0;
      const target = all[nextIndex];
      if (!target) return;

      if (onSelectCase) {
        onSelectCase(target.id);
      } else {
        setCaseItem(target);
        resetSubmission(null);
        setStage('ask');
        setInputValue('');
      }
    },
    [caseItem.id, onSelectCase, resetSubmission, setStage]
  );

  const handleNextTopic = useCallback(() => {
    const all = getAllCases();
    const others = all.filter((c) => c.id !== caseItem.id);
    if (!others.length) {
      if (onOpenArchives) onOpenArchives();
      return;
    }

    const currentIdx = all.findIndex((c) => c.id === caseItem.id);
    const ordered =
      currentIdx >= 0
        ? [...all.slice(currentIdx + 1), ...all.slice(0, currentIdx)]
        : others;
    const nextUnanswered = ordered.find((c) => !readAnswer(c.id, lang));
    const target = nextUnanswered || ordered[0];

    if (onSelectCase) {
      onSelectCase(target.id);
    } else {
      setCaseItem(target);
      resetSubmission(null);
      setStage('ask');
      setInputValue('');
    }
  }, [caseItem.id, lang, onSelectCase, onOpenArchives, resetSubmission, setStage]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!isAsk) return;
    if (!inputValue.trim()) {
      inputRef.current?.focus();
      return;
    }
    interactedRef.current = true;
    submitAnswer(inputValue);
  };

  const handleResetStage = () => {
    setStage('ask');
    resetSubmission(null);
    setEchoedIds(new Set());
    setInputValue('');
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleToggleEcho = useCallback((rowId) => {
    setEchoedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  }, []);

  const handleSelectCrowdTag = useCallback(
    (tagText) => {
      if (!isAsk || !tagText) return;
      const matched = locale?.options?.find(
        (opt) => opt.tag === tagText || stripQuotes(opt.text) === tagText
      );
      setInputValue(matched ? stripQuotes(matched.text) : tagText);
      inputRef.current?.focus();
    },
    [isAsk, locale]
  );

  return (
    <div className={`mirror-stage is-${stage}`}>
      <CrowdCanvas
        fieldResolved={isResult || isHealing}
        bucketId={bucketId}
        selectedPct={selectedPct}
        lang={lang}
        categoryId={currentCategoryId}
        tags={isResult ? [matchedTag, ...topTags].filter(Boolean) : currentTags}
        relevantTags={isResult ? [matchedTag, ...topTags].filter(Boolean) : currentTags}
        matchedTag={matchedTag}
        inputValue={inputValue}
        liveMatchTag={liveMatchTag}
        onSelectTag={handleSelectCrowdTag}
      />

      <ResultSurface
        stage={stage}
        lang={lang}
        countLabel={countLabel}
        countNumber={countNumber}
        countNumberIndex={countNumberIndex}
        displayQuote={displayQuote}
        isCustom={isCustom}
        showHeroPct={!isCustom && !isSingleAnswer}
        selectedPct={selectedPct}
        resultStatement={resultStatement}
        topRows={topRows}
        bucketId={bucketId}
        echoedIds={echoedIds}
        satelliteOffsets={satelliteOffsets}
        answerText={answer?.text}
        nominated={nominated}
        submitState={submitState}
        onToggleEcho={handleToggleEcho}
        onOpenShare={() => setShareOpen(true)}
        onNominate={nominateAnswer}
        onResetStage={handleResetStage}
        onNextTopic={handleNextTopic}
      />

      {!isResult && (
        <AskSurface
          caseItem={caseItem}
          lang={lang}
          category={category}
          questionParts={questionParts}
          question={locale.question}
          headingRef={headingRef}
          inputRef={inputRef}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSubmit={handleFormSubmit}
          onStepTopic={handleStepTopic}
          countLabel={countLabel}
          countNumber={countNumber}
          countNumberIndex={countNumberIndex}
          quoteMarks={quoteMarks}
          isExiting={isHealing}
        />
      )}

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        caseItem={caseItem}
        lang={lang}
        quote={displayQuote}
        pct={selectedPct}
        showHeroPct={!isCustom && !isSingleAnswer}
        statement={resultStatement}
        countLabel={countLabel}
        category={category}
        topRows={topRows}
        bucketId={bucketId}
      />
    </div>
  );
}
