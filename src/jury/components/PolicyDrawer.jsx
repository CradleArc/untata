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
        className={`case-drawer-backdrop ${isOpen ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        ref={drawerRef}
        className={`case-drawer ${isOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={docData.title}
      >
        <div className="case-drawer-header">
          <div className="drawer-title-row">
            <h2 className="drawer-heading">{docData.title}</h2>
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

        <div className="case-drawer-filters" role="tablist">
          {['guide', 'privacy', 'terms'].map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              className={`drawer-filter-pill ${activeTab === tabKey ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tabKey)}
              role="tab"
              aria-selected={activeTab === tabKey}
            >
              {t(lang, tabKey === 'guide' ? 'header.guide' : `footer.${tabKey}`)}
            </button>
          ))}
        </div>

        <div className="case-drawer-list">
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
