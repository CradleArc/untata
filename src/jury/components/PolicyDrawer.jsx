import React, { useEffect, useRef, useState } from 'react';
import { LEGAL_DOCS } from '../modules/legal.js';
import { t } from '../../i18n/index.js';

export default function PolicyDrawer({
  isOpen = false,
  initialType = 'privacy',
  onClose,
  lang = 'en',
}) {
  const [activeTab, setActiveTab] = useState(initialType);
  const drawerRef = useRef(null);

  useEffect(() => {
    if (initialType) {
      setActiveTab(initialType);
    }
  }, [initialType]);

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

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const docData = (LEGAL_DOCS[lang] || LEGAL_DOCS.en)[activeTab] || (LEGAL_DOCS.en)[activeTab];

  return (
    <>
      <div
        className={`policy-drawer-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        ref={drawerRef}
        className={`policy-drawer ${isOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={docData.title}
      >
        <div className="policy-drawer-header">
          <div className="policy-tab-group" role="tablist">
            <button
              type="button"
              className={`policy-tab-btn ${activeTab === 'guide' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('guide')}
              role="tab"
              aria-selected={activeTab === 'guide'}
            >
              {t(lang, 'header.guide')}
            </button>
            <button
              type="button"
              className={`policy-tab-btn ${activeTab === 'privacy' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('privacy')}
              role="tab"
              aria-selected={activeTab === 'privacy'}
            >
              {t(lang, 'footer.privacy')}
            </button>
            <button
              type="button"
              className={`policy-tab-btn ${activeTab === 'terms' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('terms')}
              role="tab"
              aria-selected={activeTab === 'terms'}
            >
              {t(lang, 'footer.terms')}
            </button>
          </div>

          <button
            type="button"
            className="policy-drawer-close"
            onClick={onClose}
            aria-label={t(lang, 'archives.close')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="policy-drawer-body">
          <div className="policy-title-block">
            <h2 className="policy-heading">{docData.title}</h2>
            <p className="policy-subtitle">{docData.subtitle}</p>
          </div>

          <div className="policy-items-list">
            {docData.items.map((item, idx) => (
              <div key={idx} className="policy-card">
                <h3 className="policy-item-heading">{item.heading}</h3>
                <p className="policy-item-body">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="policy-footer-note">
            <p>{t(lang, 'footer.disclaimer')}</p>
          </div>
        </div>
      </aside>
    </>
  );
}
