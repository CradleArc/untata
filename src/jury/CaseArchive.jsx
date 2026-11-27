import React, { useState } from 'react';
import { getCategoryList, getCategoryName } from './categories.js';
import { getAllCases } from './cases.js';
import { LOCALES, t } from '../i18n/index.js';
import SiteHeader from '../site/SiteHeader.jsx';
import '../styles.css';

export default function CaseArchive({ lang = 'en' }) {
  const [activeCategory, setActiveCategory] = useState('all');
  const allCases = getAllCases();
  const homeUrl = LOCALES[lang]?.home || '/';

  const getCaseCategory = (c) => (c.locales?.[lang] || c.locales?.en)?.category || c.category;

  const filteredCases = activeCategory === 'all'
    ? allCases
    : allCases.filter((c) => getCaseCategory(c) === activeCategory);

  const getCaseUrl = (caseId) => {
    const base = LOCALES[lang]?.home.replace(/\/$/, '') || '';
    return `${base}/cases/${caseId}`;
  };

  return (
    <div className="home-dark archive-view" lang={LOCALES[lang]?.htmlLang || 'en'}>
      <SiteHeader lang={lang} theme="dark" />

      <main className="main-content archive-main">
        <div className="archive-hero">
          <div className="archive-badge">
            <span className="archive-badge-dot"></span>
            <span>{t(lang, 'archives.title')}</span>
          </div>
          <h1 className="archive-heading">{t(lang, 'archives.title')}</h1>
          <p className="archive-sub">{t(lang, 'archives.desc')}</p>

          <div className="archive-filters" role="tablist">
            <button
              type="button"
              className={`archive-filter-pill ${activeCategory === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              {t(lang, 'archives.all')}
              <span className="pill-count">{allCases.length}</span>
            </button>
            {getCategoryList(lang).map((cat) => {
              const count = allCases.filter((c) => getCaseCategory(c) === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`archive-filter-pill ${activeCategory === cat.id ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  {cat.name}
                  <span className="pill-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="archive-grid">
          {filteredCases.map((c) => {
            const loc = c.locales[lang] || c.locales.en;
            const catName = getCategoryName(getCaseCategory(c), lang);

            return (
              <a key={c.id} href={getCaseUrl(c.id)} className="archive-card">
                <div className="archive-card-header">
                  <span className="card-case-num">CASE #{c.caseNumber}</span>
                  <span className="card-cat-badge">{catName}</span>
                  <span className="card-time">{c.time}</span>
                </div>

                <h2 className="archive-card-question">{loc.question}</h2>
                <p className="archive-card-scene">{loc.scene}</p>

                <div className="archive-card-options">
                  {loc.options.map((opt) => (
                    <div key={opt.id} className="archive-option-chip">
                      <span className="option-tag">{opt.tag}</span>
                      <span className="option-text">{opt.text}</span>
                    </div>
                  ))}
                </div>

                <div className="archive-card-footer">
                  <span className="archive-enter-label">{t(lang, 'archives.viewCase')}</span>
                  <span className="archive-enter-arrow">→</span>
                </div>
              </a>
            );
          })}
        </div>

        <div className="archive-bottom-nav">
          <a href={homeUrl} className="archive-back-today">
            <span aria-hidden="true">←</span>
            <span>{t(lang, 'archives.backToday')}</span>
          </a>
        </div>
      </main>
    </div>
  );
}
