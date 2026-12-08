import React, { useEffect, useRef, useState } from 'react';
import { LANG_ORDER, LOCALES, homeLinks, t } from '../i18n/index.js';
import { getAllCases } from '../jury/cases.js';

/**
 * 顶栏只有两样东西：品牌，语言。
 * 没有导航、没有下载按钮——网站不推销 App。
 */
export default function SiteHeader({ lang = 'en', langLinks = null, theme = 'light', activeCaseId = null, onSelectCase = null }) {
  const links = langLinks || homeLinks();
  const home = LOCALES[lang]?.home || '/';
  const archivesUrl = (LOCALES[lang]?.home.replace(/\/$/, '') || '') + '/cases';

  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const issuesRef = useRef(null);
  const issues = onSelectCase
    ? [...getAllCases()].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    : [];

  useEffect(() => {
    if (!issuesOpen) return undefined;
    const onDown = (event) => {
      if (issuesRef.current && !issuesRef.current.contains(event.target)) setIssuesOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setIssuesOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [issuesOpen]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <header className={`site-header ${theme === 'dark' ? 'is-dark' : ''}`}>
      <a className="site-mark" href={home}>
        <svg
          className="site-mark-glyph"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.2" />
          <path d="M8.2 9v3.6a3.8 3.8 0 0 0 7.6 0V9" strokeLinecap="round" />
        </svg>
        <span className="site-mark-text">
          <span className="site-mark-word">Untata</span>
          <span className="site-mark-sub">{t(lang, 'header.tagline')}</span>
        </span>
      </a>

      {onSelectCase && (
        <div className="site-issues" ref={issuesRef}>
          <button
            type="button"
            className="site-issues-trigger"
            onClick={() => setIssuesOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={issuesOpen}
          >
            <span>{t(lang, 'header.archives')}</span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" className="site-lang-caret">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {issuesOpen && (
            <ul className="issues-menu" role="listbox" aria-label={t(lang, 'archives.title')}>
              {issues.map((c) => {
                const loc = c.locales?.[lang] || c.locales?.en;
                const current = c.id === activeCaseId;
                return (
                  <li key={c.id} role="option" aria-selected={current}>
                    <button
                      type="button"
                      className={current ? 'is-on' : ''}
                      onClick={() => {
                        setIssuesOpen(false);
                        onSelectCase(c.id);
                      }}
                    >
                      <span className="issues-date">{String(c.date || '').replace(/-/g, '.')}</span>
                      <span className="issues-q">{loc?.question}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="site-actions">
        <button
          type="button"
          className="site-nav-archives"
          onClick={() => window.dispatchEvent(new CustomEvent('open-policy', { detail: 'guide' }))}
        >
          {t(lang, 'header.guide')}
        </button>
        <div className="site-lang-wrap" ref={wrapRef}>
          <button
            type="button"
            className="site-lang"
            onClick={() => setOpen((value) => !value)}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            <span className="site-lang-full">{LOCALES[lang]?.name}</span>
            <span className="site-lang-short">{LOCALES[lang]?.label}</span>
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
              className="site-lang-caret"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {open && (
            <ul className="lang-menu" role="listbox" aria-label={t(lang, 'header.language')}>
              {LANG_ORDER.map((code) => {
                const current = code === lang;
                return (
                  <li key={code} role="option" aria-selected={current}>
                    <a
                      href={links[code] || homeLinks()[code]}
                      hrefLang={LOCALES[code].htmlLang}
                      className={current ? 'is-on' : ''}
                      onClick={() => {
                        setOpen(false);
                        if (!current) {
                          try {
                            sessionStorage.setItem('untata.lang.switched', 'true');
                          } catch {
                            // ignore
                          }
                        }
                      }}
                    >
                      <span>{LOCALES[code].name}</span>
                      {current && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </header>
  );
}
