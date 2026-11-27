import React, { useEffect, useRef, useState } from 'react';
import { LANG_ORDER, LOCALES, homeLinks, t } from '../i18n/index.js';

/**
 * 顶栏只有两样东西：品牌，语言。
 * 没有导航、没有下载按钮——网站不推销 App。
 */
export default function SiteHeader({ lang = 'en', langLinks = null, theme = 'light', onOpenArchives = null }) {
  const links = langLinks || homeLinks();
  const home = LOCALES[lang]?.home || '/';
  const archivesUrl = (LOCALES[lang]?.home.replace(/\/$/, '') || '') + '/cases';

  const [open, setOpen] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open && !pendingLang) return undefined;

    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setPendingLang(null);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, pendingLang]);

  const handleConfirmSwitch = () => {
    if (!pendingLang) return;
    try {
      sessionStorage.setItem('untata.lang.switched', 'true');
    } catch {
      // ignore
    }
    const targetUrl = links[pendingLang] || homeLinks()[pendingLang];
    window.location.href = targetUrl;
  };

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
        <span className="site-mark-word">Untata</span>
      </a>

      <div className="site-actions">
        <button
          type="button"
          className="site-nav-archives"
          onClick={() => window.dispatchEvent(new CustomEvent('open-policy', { detail: 'guide' }))}
        >
          {t(lang, 'header.guide')}
        </button>
        <button
          type="button"
          className="site-nav-archives"
          onClick={() => {
            if (onOpenArchives) {
              onOpenArchives();
            } else {
              window.location.href = archivesUrl;
            }
          }}
        >
          {t(lang, 'header.archives')}
        </button>
        <div className="site-lang-wrap" ref={wrapRef}>
          <button
            type="button"
            className="site-lang"
            onClick={() => setOpen((value) => !value)}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            <svg width="14.5" height="14.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" />
            </svg>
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
                      onClick={(e) => {
                        if (!current) {
                          e.preventDefault();
                          setOpen(false);
                          setPendingLang(code);
                        } else {
                          setOpen(false);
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

      {/* 语言切换确认微模态 */}
      {pendingLang && (
        <div
          className="switch-dialog-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingLang(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={t(lang, 'switchModal.title', { target: LOCALES[pendingLang]?.name })}
        >
          <div className="switch-dialog-box">
            <h3 className="switch-dialog-title">
              {t(lang, 'switchModal.title', { target: LOCALES[pendingLang]?.name })}
            </h3>
            <p className="switch-dialog-desc">
              {t(lang, 'switchModal.desc')}
            </p>
            <div className="switch-dialog-actions">
              <button
                type="button"
                className="switch-btn-cancel"
                onClick={() => setPendingLang(null)}
              >
                {t(lang, 'switchModal.cancel')}
              </button>
              <button
                type="button"
                className="switch-btn-confirm"
                onClick={handleConfirmSwitch}
              >
                {t(lang, 'switchModal.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
