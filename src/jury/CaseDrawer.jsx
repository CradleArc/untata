import React, { useEffect, useRef, useState } from 'react';
import { getCategoryList, getCategoryName } from './categories.js';
import { getAllCases } from './cases.js';
import { LOCALES, t } from '../i18n/index.js';

export default function CaseDrawer({
  isOpen = false,
  onClose,
  onSelectCase,
  currentCaseId,
  lang = 'en',
}) {
  const [activeCategory, setActiveCategory] = useState('all');
  const drawerRef = useRef(null);
  const listRef = useRef(null);
  const allCases = getAllCases();

  // ESC key listener & body scroll lock
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    // Reset list scroll to top when opening
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const getCaseCategory = (c) => (c.locales?.[lang] || c.locales?.en)?.category || c.category;

  // 永远将当前选中的案件置于第一位，其余按日期倒序排列
  const sortedCases = [...allCases].sort((a, b) => {
    if (a.id === currentCaseId) return -1;
    if (b.id === currentCaseId) return 1;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });

  const filteredCases = activeCategory === 'all'
    ? sortedCases
    : sortedCases.filter((c) => getCaseCategory(c) === activeCategory);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`case-drawer-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        ref={drawerRef}
        className={`case-drawer ${isOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'archives.title')}
      >
        {/* Header */}
        <div className="case-drawer-header">
          <div className="drawer-title-row">
            <h2 className="drawer-heading">{t(lang, 'archives.title')}</h2>
          </div>

          <button
            type="button"
            className="case-drawer-close"
            onClick={onClose}
            aria-label={t(lang, 'archives.close')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="case-drawer-filters" role="tablist">
          <button
            type="button"
            className={`drawer-filter-pill ${activeCategory === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            {t(lang, 'archives.all')}
            <span className="drawer-pill-count">{allCases.length}</span>
          </button>

          {getCategoryList(lang).map((cat) => {
            const count = allCases.filter((c) => getCaseCategory(c) === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                className={`drawer-filter-pill ${activeCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.name}
                <span className="drawer-pill-count">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Vertical Cases Index List */}
        <div className="case-drawer-list" ref={listRef}>
          {filteredCases.map((c) => {
            const loc = c.locales[lang] || c.locales.en;
            const catName = getCategoryName(getCaseCategory(c), lang);
            const isCurrent = c.id === currentCaseId;

            return (
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                className={`drawer-case-card ${isCurrent ? 'is-current' : ''}`}
                onClick={() => {
                  onSelectCase?.(c.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCase?.(c.id);
                  }
                }}
              >
                <div className="drawer-card-top">
                  <div className="drawer-card-meta">
                    <span className="drawer-case-num">CASE #{c.caseNumber}</span>
                    <span className="drawer-cat-badge">{catName}</span>
                    {c.date && <span className="drawer-case-date">{c.date}</span>}
                  </div>
                  {isCurrent && (
                    <span className="drawer-current-badge">
                      <span className="drawer-active-dot" />
                      {t(lang, 'archives.currentBadge')}
                    </span>
                  )}
                </div>

                <h3 className="drawer-case-question">{loc.question}</h3>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
