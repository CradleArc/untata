import React from 'react';
import { t } from '../../i18n/index.js';

/** 幕前提问与输入层：日期/切片元标、核心问题、参与人数切题胶囊与原话输入框。 */
export default function AskSurface({
  caseItem,
  lang,
  category,
  questionParts,
  question,
  headingRef,
  inputRef,
  inputValue,
  onInputChange,
  onSubmit,
  onStepTopic,
  countLabel,
  countNumber,
  countNumberIndex,
  quoteMarks,
  isExiting,
}) {
  return (
    <div
      className={`stage-surface stage-foreground ${isExiting ? 'is-exiting' : 'is-asking'}`}
      aria-hidden={isExiting}
    >
      <p className="stage-kicker">
        {caseItem.date && (
          <>
            <span className="stage-kicker-date">{String(caseItem.date).replace(/-/g, '.')}</span>
            <span className="stage-kicker-rule" aria-hidden="true" />
          </>
        )}
        <span className="stage-kicker-category">{category}</span>
      </p>

      <div className="stage-heading-block">
        <h1
          key={`${caseItem.id}-${lang}`}
          id="stage-question"
          ref={headingRef}
          tabIndex={-1}
          className="stage-question"
        >
          {questionParts ? (
            <>
              {questionParts[0]}
              <br className="question-break" />
              {questionParts[1]}
            </>
          ) : (
            question
          )}
        </h1>
      </div>

      <div className="stage-top-meta">
        <button
          type="button"
          className="stage-nav-arrow"
          onClick={() => onStepTopic(-1)}
          aria-label="Previous topic"
          disabled={isExiting}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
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
        <button
          type="button"
          className="stage-nav-arrow"
          onClick={() => onStepTopic(1)}
          aria-label="Next topic"
          disabled={isExiting}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      <div className="stage-interaction-block">
        <form className="stage-input-form" onSubmit={onSubmit}>
          <div className="stage-quote-input-box">
            <span className="quote-mark" aria-hidden="true">
              {quoteMarks[0]}
            </span>
            <input
              ref={inputRef}
              type="text"
              className="stage-quote-input"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder={t(lang, 'answer.inputPlaceholder')}
              maxLength={80}
              autoComplete="off"
              enterKeyHint="send"
              disabled={isExiting}
            />
            <button
              type="submit"
              className="stage-confirm-btn"
              disabled={isExiting}
            >
              <span className="stage-confirm-label">{t(lang, 'answer.submitConfirm')}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
