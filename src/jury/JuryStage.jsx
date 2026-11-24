import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCategoryName, getCategoryTags } from './categories.js';
import { getCaseById, getTodayCase } from './cases.js';
import { classify } from '../lib/classify.js';
import { fetchTally, nominateLine, submitVote } from '../lib/api.js';
import { t } from '../i18n/index.js';
import { buildLexicon } from './modules/words.js';
import {
  getOrCreateVoterId,
} from './modules/storage.js';
import CrowdCanvas from './components/CrowdCanvas.jsx';
import ShareModal from './components/ShareModal.jsx';

// ==========================================================================
// 单一真理来源 (Single Source of Truth)
// 共识场展示的核心选项数量：修改此处数字一键全局响应式生效
// ==========================================================================
export const CONSENSUS_TOP_LIMIT = 6;

const NUMBER_LOCALE = {
  en: 'en-US',
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  ja: 'ja-JP',
};

const QUOTE_MARKS = {
  en: ['“', '”'],
  zh: ['“', '”'],
  'zh-TW': ['「', '」'],
  ja: ['「', '」'],
};

function stripQuotes(str) {
  return String(str || '').replace(/[“”"'‘’「」『』]/g, '').trim();
}

/**
 * 连续场域推演舞台 (JuryStage)
 * 交互：输入框主场 + 底部引信唤醒 + 原位蜕变转场
 * 纯净：前台 100% 原话，零标签，无 12:10 与场景描述
 */
export default function JuryStage({
  lang = 'en',
  initialCaseId,
  activeCaseId: controlledCaseId,
  onOpenArchives,
}) {
  const targetInitialId = controlledCaseId || initialCaseId;
  const [caseItem, setCaseItem] = useState(() =>
    targetInitialId ? getCaseById(targetInitialId) : getTodayCase()
  );
  const [stage, setStage] = useState('ask');
  const [answer, setAnswer] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [tallyData, setTallyData] = useState(null);
  const [sync, setSync] = useState('loading');
  const [submitState, setSubmitState] = useState('idle');
  const [nominated, setNominated] = useState(false);
  const [echoedIds, setEchoedIds] = useState(() => new Set());
  const [shareOpen, setShareOpen] = useState(false);

  const headingRef = useRef(null);
  const inputRef = useRef(null);
  const voterIdRef = useRef(null);
  const requestSeq = useRef(0);
  const interactedRef = useRef(false);
  const lastLangRef = useRef(lang);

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

  const lexicon = useMemo(() => buildLexicon(caseItem, lang), [caseItem, lang]);

  const loadTally = useCallback(async () => {
    setSync('loading');
    try {
      const data = await fetchTally(caseItem.id, lang);
      if (!data || !data.counts) throw new Error('INVALID_TALLY');

      if (!initialCaseId && !controlledCaseId && data.caseId && data.caseId !== caseItem.id) {
        const nextCase = getCaseById(data.caseId);
        setCaseItem(nextCase);
        if (!interactedRef.current) {
          setAnswer(null);
          setStage('ask');
          setInputValue('');
        }
      }

      setTallyData(data);
      setSync('ready');
    } catch {
      setSync('error');
    }
  }, [caseItem.id, initialCaseId, controlledCaseId, lang]);

  // 同步外部受控 caseId：每次切换题目都从纯净提问态开始
  useEffect(() => {
    if (controlledCaseId && controlledCaseId !== caseItem.id) {
      const nextCase = getCaseById(controlledCaseId);
      setCaseItem(nextCase);
      interactedRef.current = false;
      setStage('ask');
      setAnswer(null);
      setInputValue('');
      setTallyData(null);
      setSubmitState('idle');
      loadTally();
    }
  }, [controlledCaseId, caseItem.id, lang, loadTally]);

  // 初始化舞台：不缓存历史作答，每次打开/刷新均以纯净提问态开始
  useEffect(() => {
    voterIdRef.current = getOrCreateVoterId();

    lastLangRef.current = lang;

    try {
      if (typeof window !== 'undefined' && sessionStorage.getItem('untata.lang.switched') === 'true') {
        sessionStorage.removeItem('untata.lang.switched');
      }
    } catch {
      // ignore
    }

    const current = targetInitialId ? getCaseById(targetInitialId) : getTodayCase();
    if (current.id !== caseItem.id) setCaseItem(current);

    const urlStage = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('stage') : null;
    if (urlStage === 'result') {
      const demoAnswer = { id: 'o1', bucketId: 'o1', text: locale.options[0]?.text || '', lang };
      setAnswer(demoAnswer);
      setStage('result');
    } else {
      setAnswer(null);
      setStage('ask');
      setInputValue('');
    }

    loadTally();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, targetInitialId]);

  const displayTally = tallyData;

  const tally = useMemo(() => {
    const counts = displayTally?.counts || {};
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

    const total = displayTally?.total || 0;

    return {
      total,
      rows: rows.map((row) => ({
        ...row,
        pct: total > 0 ? (row.votes / total) * 100 : 0,
      })),
    };
  }, [displayTally, locale.options, lang]);

  const bucketId = answer?.bucketId || answer?.id || null;
  const isCustom = bucketId === 'custom';
  const matchedOption = useMemo(() => {
    if (!bucketId || !locale?.options) return null;
    return locale.options.find((opt) => opt.id === bucketId) || null;
  }, [bucketId, locale]);
  const matchedTag = matchedOption?.tag || (bucketId === 'custom' ? (locale.customTag || '其他') : '');
  const selectedRow = tally.rows.find((row) => row.id === bucketId);
  const selectedPct = selectedRow ? Math.round(selectedRow.pct) : 0;
  const quoteMarks = QUOTE_MARKS[lang] || QUOTE_MARKS.en;

  // 全屏总数严格为 CONSENSUS_TOP_LIMIT (10)：
  // 1 席归属于中央大字 Hero（用户自身原话与共鸣比例），下方星丛展示其余 N - 1 (9) 席群体共识，绝不重复自身
  const topRows = useMemo(() => {
    if (!tally.rows || tally.rows.length === 0) return [];

    // 排除已在中央作为主焦点 Hero 呈现的自身选项，避免自身重复出现
    const otherRows = tally.rows.filter((r) => r.id !== bucketId);

    const sorted = [...otherRows].sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return Math.random() - 0.5;
    });

    const SATELLITE_LIMIT = Math.max(1, CONSENSUS_TOP_LIMIT - 1);
    return sorted.slice(0, SATELLITE_LIMIT);
  }, [tally.rows, bucketId]);

  // 每次进入结果态随机生成有机错落偏移，让每个人看到的星丛位置都独一无二
  const satelliteOffsets = useMemo(() => {
    if (stage !== 'result') return [];
    return topRows.map(() => ({
      x: Math.round((Math.random() - 0.5) * 44),
      y: Math.round((Math.random() - 0.5) * 26),
    }));
  }, [stage, topRows]);

  const topTags = useMemo(
    () => topRows.map((r) => r.tag).filter(Boolean),
    [topRows]
  );

  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    if (stage !== 'result') {
      setAnimatedPct(0);
      return undefined;
    }

    const target = selectedPct;
    const duration = 850;
    const startTime = performance.now();

    let frameId;
    const update = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setAnimatedPct(Math.round(ease * target));

      if (progress < 1) {
        frameId = requestAnimationFrame(update);
      }
    };

    frameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameId);
  }, [stage, selectedPct]);

  const displayQuote = useMemo(() => {
    let raw = answer?.text;
    if (!raw) {
      const opt = locale.options.find((o) => o.id === (answer?.bucketId || answer?.id));
      raw = opt?.text || locale.options[0]?.text || '';
    }
    const clean = stripQuotes(raw);
    return clean ? `${quoteMarks[0]}${clean}${quoteMarks[1]}` : '';
  }, [answer?.text, answer?.bucketId, answer?.id, locale.options, quoteMarks]);

  // 社交分享海报专用：完整汇聚用户原话（YOU）与其余 9 项共识（共 10 项），按比例从高到低排序
  const shareRows = useMemo(() => {
    if (!tally.rows || tally.rows.length === 0) return [];

    const list = [];
    if (selectedRow) {
      list.push({
        ...selectedRow,
        text: selectedRow.text || displayQuote,
        isUserChoice: true,
      });
      topRows.forEach((r) => {
        if (r.id !== bucketId) {
          list.push({
            ...r,
            isUserChoice: false,
          });
        }
      });
    } else {
      tally.rows.slice(0, CONSENSUS_TOP_LIMIT).forEach((r) => {
        list.push({
          ...r,
          isUserChoice: false,
        });
      });
    }

    return list.sort((a, b) => {
      if (b.pct !== a.pct) return b.pct - a.pct;
      if (a.isUserChoice) return -1;
      if (b.isUserChoice) return 1;
      return 0;
    });
  }, [tally.rows, selectedRow, displayQuote, topRows, bucketId]);

  const isResult = stage === 'result';

  const askTotal = tallyData?.total;
  const countLabel =
    askTotal == null
      ? '—'
      : askTotal < 10
        ? t(lang, 'state.early')
        : t(lang, 'ask.count', { count: numberFormatter.format(askTotal) });

  const resultStatement = isCustom
    ? t(lang, 'result.customLine')
    : lang === 'zh'
      ? `${selectedPct}% 的人也听到过类似的话`
      : lang === 'zh-TW'
        ? `${selectedPct}% 的人也聽過類似的話`
        : lang === 'ja'
          ? `${selectedPct}% の人も同じ言葉を経験`
          : `${selectedPct}% of people heard a line like this`;

  const doSubmit = (rawText, matchedOptionId = null) => {
    const text = rawText.trim();
    if (!text) return;

    interactedRef.current = true;
    setNominated(false);
    setEchoedIds(new Set());
    requestSeq.current += 1;
    const requestId = requestSeq.current;

    // 判断是否精确匹配到预置选项
    let chosenOptionId = matchedOptionId;
    if (!chosenOptionId) {
      const cleanInput = stripQuotes(text).toLowerCase();
      const directMatch = locale.options.find(
        (opt) => stripQuotes(opt.text).toLowerCase() === cleanInput
      );
      if (directMatch) {
        chosenOptionId = directMatch.id;
      }
    }

    let payload = null;
    if (chosenOptionId) {
      payload = {
        id: chosenOptionId,
        bucketId: chosenOptionId,
        text,
      };
    } else {
      const match = classify(text, { locale: lang, caseId: caseItem.id, category: caseItem.category });
      const nextBucket =
        match && (match.caseId === caseItem.id || match.categoryId === caseItem.category) && match.optionId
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
    setStage('result');
    setSubmitState('submitting');
    const voterId = voterIdRef.current || getOrCreateVoterId();

    submitVote({
      caseId: caseItem.id,
      optionId: payload.id,
      voterId,
      text: payload.id === 'custom' ? text : undefined,
      locale: lang,
    })
      .then((data) => {
        if (requestId !== requestSeq.current) return;

        if (data?.counts) {
          setTallyData({ counts: data.counts, total: data.total });
          setSync('ready');
        }

        const serverAnswer = {
          ...payload,
          bucketId: data?.bucketId || payload.bucketId,
          lang,
        };
        setAnswer(serverAnswer);
        setSubmitState('ready');
      })
      .catch(() => {
        if (requestId !== requestSeq.current) return;
        setSubmitState('error');
      });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isResult) return;
    doSubmit(inputValue);
  };

  const handleResetStage = () => {
    setStage('ask');
    setSubmitState('idle');
    setNominated(false);
    setEchoedIds(new Set());
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleToggleEcho = (rowId) => {
    setEchoedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  };

  const handleNominate = async () => {
    if (nominated || !answer?.text) return;
    setNominated(true);
    try {
      await nominateLine({ caseId: caseItem.id, locale: lang, text: answer.text });
    } catch {
      // 静默兜底，不打断当前情绪流
    }
  };

  const handleSelectCrowdTag = useCallback(
    (tagText) => {
      if (isResult || !tagText) return;
      const matched = locale?.options?.find(
        (opt) => opt.tag === tagText || stripQuotes(opt.text) === tagText
      );
      const nextText = matched ? stripQuotes(matched.text) : tagText;
      setInputValue(nextText);
      inputRef.current?.focus();
    },
    [isResult, locale]
  );

  return (
    <div className={`mirror-stage ${isResult ? 'is-result' : 'is-ask'}`}>
      <CrowdCanvas
        fieldResolved={isResult}
        bucketId={bucketId}
        selectedPct={selectedPct}
        lang={lang}
        categoryId={currentCategoryId}
        tags={isResult ? [matchedTag, ...topTags].filter(Boolean) : currentTags}
        relevantTags={isResult ? [matchedTag, ...topTags].filter(Boolean) : currentTags}
        matchedTag={matchedTag}
        onSelectTag={handleSelectCrowdTag}
      />

      <div className={`stage-surface ${isResult ? 'is-resolved' : 'is-asking'}`}>
        {/* 顶部元信息（期数 + 统一实时统计胶囊） */}
        <div className="stage-top-meta">
          <span className="stage-issue">
            {t(lang, 'ask.issue', { n: caseItem.caseNumber })}
          </span>
          <span className="mirror-stat-pill">
            {countLabel}
          </span>
        </div>

        {/* 核心问题（宁静淡入淡出） */}
        <div className="stage-heading-block">
          <h1
            key={`${caseItem.id}-${lang}`}
            id="stage-question"
            ref={headingRef}
            tabIndex={-1}
            className="stage-question"
          >
            {locale.question}
          </h1>
        </div>

        {/* 交互演化区（输入框与引信 -> 原位蜕变为你的原话与共鸣） */}
        <div className="stage-interaction-block">
          {!isResult ? (
            <form className="stage-input-form" onSubmit={handleFormSubmit}>
              {/* 主输入框：带仪式感的大号原话框 */}
              <div className="stage-quote-input-box">
                <span className="quote-mark" aria-hidden="true">
                  {quoteMarks[0]}
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  className="stage-quote-input"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={t(lang, 'answer.inputPlaceholder')}
                  maxLength={80}
                  autoComplete="off"
                  enterKeyHint="send"
                />
                <span className="quote-mark" aria-hidden="true">
                  {quoteMarks[1]}
                </span>
                <button
                  type="submit"
                  className="stage-confirm-btn"
                  disabled={!inputValue.trim()}
                >
                  {t(lang, 'answer.submitConfirm')}
                </button>
              </div>

              {/* 微字信任协议通知（默认通知，不阻断情绪流） */}
              <div className="stage-policy-notice">
                <span>{t(lang, 'policy.noticePrefix')}</span>{' '}
                <button
                  type="button"
                  className="policy-link-btn"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-policy', { detail: 'privacy' }))}
                >
                  {t(lang, 'footer.privacy')}
                </button>{' '}
                <span>{t(lang, 'policy.noticeAnd')}</span>{' '}
                <button
                  type="button"
                  className="policy-link-btn"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-policy', { detail: 'terms' }))}
                >
                  {t(lang, 'footer.terms')}
                </button>
                <span className="policy-badge">{t(lang, 'policy.noticeSuffix')}</span>
              </div>
            </form>
          ) : (
            <div className={`stage-resolved-core ${isCustom ? 'is-custom-result' : ''}`}>
              {/* 原话蜕变大字与归属提示 */}
              <div className="resolved-quote-container">
                <div className="resolved-meta-row">
                  <span className="resolved-kicker">
                    {t(lang, 'result.yourLine')} · {category}
                  </span>
                  <span className="mirror-stat-pill">
                    {countLabel}
                  </span>
                </div>
                <h2 className="resolved-quote">{displayQuote}</h2>
              </div>

              {/* 中央纯净共识大数字（仅在命中预设共识桶时展示，未命中时避免误导性 0%） */}
              {!isCustom && (
                <div className="typographic-focal-void">
                  <div
                    className="consensus-hero-pct"
                    aria-label={`${selectedPct}%`}
                  >
                    <span className="hero-pct-num">{selectedPct}</span>
                    <span className="hero-pct-sign">%</span>
                  </div>
                </div>
              )}

              {/* 共识辅助提示 */}
              <div className="resolved-consensus-subline">
                <span className="subline-statement">{resultStatement}</span>
              </div>

              {/* 星丛回响共识场（平等散落呈现大家写下的话，承接背景向心汇聚） */}
              <div className="constellation-orbit-field">
                {topRows.map((row, index) => {
                  const isUserChoice = row.id === bucketId;
                  const isEchoed = echoedIds.has(row.id);
                  const rowPct = Math.round(row.pct);
                  const offset = satelliteOffsets[index] || { x: 0, y: 0 };
                  return (
                    <button
                      key={row.id}
                      type="button"
                      style={{
                        '--slot-idx': index,
                        '--x-offset': `${offset.x}px`,
                        '--y-offset': `${offset.y}px`,
                      }}
                      className={`constellation-satellite ${isUserChoice ? 'is-user-choice' : ''} ${isEchoed ? 'is-echoed' : ''}`}
                      onClick={() => handleToggleEcho(row.id)}
                      aria-pressed={isEchoed}
                    >
                      <span className="satellite-pct">
                        {rowPct}%
                        {isUserChoice && <span className="satellite-you-tag">YOU</span>}
                        {isEchoed && <span className="satellite-echo-tag">+1</span>}
                      </span>
                      <span className="satellite-quote">
                        {stripQuotes(row.text || row.tag)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 极简底部操作栏：重写与分享共识卡 */}
              <div className="stage-actions-bar">
                <button
                  type="button"
                  className="stage-action-reselect"
                  onClick={handleResetStage}
                  disabled={submitState === 'submitting'}
                >
                  <span aria-hidden="true">←</span>
                  <span>{t(lang, 'result.change')}</span>
                </button>

                {isCustom && answer?.text && (
                  <button
                    type="button"
                    className={`stage-action-nominate ${nominated ? 'is-nominated' : ''}`}
                    onClick={handleNominate}
                    disabled={nominated}
                  >
                    <span>{t(lang, nominated ? 'result.nominated' : 'result.nominate')}</span>
                  </button>
                )}

                <button
                  type="button"
                  className="stage-action-share"
                  onClick={() => setShareOpen(true)}
                  aria-label={t(lang, 'result.share')}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                  <span>{t(lang, 'result.share')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 群体共识 1:1 镜像社交卡片浮层（点击分享时专属展示） */}
      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        caseItem={caseItem}
        lang={lang}
        quote={displayQuote}
        pct={selectedPct}
        statement={resultStatement}
        countLabel={countLabel}
        category={category}
        topRows={topRows}
        bucketId={bucketId}
      />
    </div>
  );
}
