import React from 'react';
import { t } from '../../i18n/index.js';
import { stripQuotes } from '../modules/stage-helpers.js';

/** 幕后统计结果层：ask 态模糊透视、healing 态随碎镜合拢同步变清晰、result 态恢复交互。 */
export default function ResultSurface({
  stage,
  lang,
  countLabel,
  countNumber,
  countNumberIndex,
  displayQuote,
  isCustom,
  showHeroPct = true,
  selectedPct,
  resultStatement,
  topRows,
  bucketId,
  echoedIds,
  satelliteOffsets,
  answerText,
  nominated,
  submitState,
  onToggleEcho,
  onOpenShare,
  onNominate,
  onResetStage,
  onNextTopic,
}) {
  const isResult = stage === 'result';
  const isHealing = stage === 'healing';
  const stateClass = isResult
    ? 'is-active'
    : isHealing && submitState === 'ready'
      ? 'is-clarifying'
      : 'is-peeking';

  return (
    <div
      className={`stage-backdrop-result ${stateClass}`}
      aria-hidden={!isResult}
    >
      <div className={`stage-resolved-core ${isCustom ? 'is-custom-result' : ''}`}>
        <div className="resolved-quote-container">
          <div className="resolved-meta-row">
            <span className="mirror-stat-pill">
              {countNumberIndex >= 0 ? (
                <>
                  <span className="mirror-stat-label">
                    {countLabel.slice(0, countNumberIndex)}
                  </span>
                  <span className="mirror-stat-num">{countNumber}</span>
                  <span className="mirror-stat-label">
                    {countLabel.slice(countNumberIndex + countNumber.length)}
                  </span>
                </>
              ) : (
                <span className="mirror-stat-label">{countLabel}</span>
              )}
            </span>
          </div>
          <h2 className="resolved-quote">{displayQuote}</h2>
        </div>

        {showHeroPct && (
          <div className="consensus-hero-block">
            <div
              className="consensus-hero-pct"
              aria-label={`${selectedPct}%`}
            >
              <span className="hero-pct-num">{selectedPct}</span>
              <span className="hero-pct-sign">%</span>
            </div>
            <div className="consensus-meter" aria-hidden="true">
              <span
                className="consensus-meter-fill"
                style={{ width: `${Math.max(0, Math.min(100, selectedPct))}%` }}
              />
            </div>
          </div>
        )}

        <div className="resolved-consensus-subline">
          <span className="subline-statement">{resultStatement}</span>
        </div>

        {topRows.length > 0 && (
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
                  tabIndex={isResult ? 0 : -1}
                  style={{
                    '--slot-idx': index,
                    '--x-offset': `${offset.x}px`,
                    '--y-offset': `${offset.y}px`,
                  }}
                  className={`constellation-satellite ${isUserChoice ? 'is-user-choice' : ''} ${isEchoed ? 'is-echoed' : ''}`}
                  onClick={() => onToggleEcho(row.id)}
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
        )}

        <div className="stage-actions-bar">
          <button
            type="button"
            tabIndex={isResult ? 0 : -1}
            className="stage-action-share"
            onClick={onOpenShare}
            aria-label={t(lang, 'result.inviteOthers')}
          >
            <span>{t(lang, 'result.inviteOthers')}</span>
          </button>

          {isCustom && answerText && (
            <button
              type="button"
              tabIndex={isResult ? 0 : -1}
              className={`stage-action-nominate ${nominated ? 'is-nominated' : ''}`}
              onClick={onNominate}
              disabled={nominated}
            >
              <span>{t(lang, nominated ? 'result.nominated' : 'result.nominate')}</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={isResult ? 0 : -1}
            className="stage-action-reselect"
            onClick={onResetStage}
            disabled={submitState === 'submitting'}
          >
            <span>{t(lang, 'result.change')}</span>
          </button>

          <button
            type="button"
            tabIndex={isResult ? 0 : -1}
            className="stage-action-next"
            onClick={onNextTopic}
          >
            <span>{t(lang, 'result.nextTopic')}</span>
            <span className="stage-action-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
