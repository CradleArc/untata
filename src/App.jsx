import React, { useCallback, useEffect, useState } from 'react';
import SiteHeader from './site/SiteHeader.jsx';
import JuryStage from './jury/JuryStage.jsx';
import ShatteredMirror from './jury/components/ShatteredMirror.jsx';
import CaseDrawer from './jury/CaseDrawer.jsx';
import PolicyDrawer from './jury/components/PolicyDrawer.jsx';
import { LOCALES, localeOf } from './i18n/index.js';
import { getTodayCase } from './jury/cases.js';
import './styles.css';

export default function App({ lang = 'en', initialCaseId, initialDrawerOpen = false }) {
  const [activeCaseId, setActiveCaseId] = useState(() => initialCaseId || getTodayCase().id);
  const [stage, setStage] = useState('ask');
  const [drawerOpen, setDrawerOpen] = useState(initialDrawerOpen);
  const [policyState, setPolicyState] = useState({ isOpen: false, type: 'privacy' });

  // 监听政策抽屉全局打开事件（来自输入微提示或 Footer 链接）
  useEffect(() => {
    const onOpenPolicy = (e) => {
      const type = ['guide', 'terms', 'privacy'].includes(e.detail) ? e.detail : 'privacy';
      setPolicyState({ isOpen: true, type });
    };
    window.addEventListener('open-policy', onOpenPolicy);
    return () => window.removeEventListener('open-policy', onOpenPolicy);
  }, []);

  // Synchronize with browser Back / Forward buttons
  useEffect(() => {
    const onPopState = (e) => {
      setStage('ask');
      if (e.state && e.state.caseId) {
        setActiveCaseId(e.state.caseId);
      } else {
        const match = window.location.pathname.match(/\/cases\/([^/]+)/);
        if (match && match[1]) {
          setActiveCaseId(match[1]);
        } else {
          setActiveCaseId(getTodayCase().id);
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // 当路由切换传递新 initialCaseId 时无缝保持同步
  useEffect(() => {
    if (initialCaseId && initialCaseId !== activeCaseId) {
      setActiveCaseId(initialCaseId);
    }
  }, [initialCaseId]);

  const handleSelectCase = useCallback((newCaseId) => {
    setActiveCaseId(newCaseId);
    setStage('ask');
    setDrawerOpen(false);

    const base = LOCALES[lang]?.home.replace(/\/$/, '') || '';
    const todayId = getTodayCase().id;
    const nextUrl = newCaseId === todayId ? (base || '/') : `${base}/cases/${newCaseId}`;

    if (window.location.pathname !== nextUrl) {
      window.history.pushState({ caseId: newCaseId }, '', nextUrl);
    }
  }, [lang]);

  return (
    <div className="home-dark" lang={localeOf(lang).htmlLang}>
      <ShatteredMirror stage={stage} />
      <SiteHeader
        lang={lang}
        theme="dark"
        activeCaseId={activeCaseId}
        onSelectCase={handleSelectCase}
      />
      <main className="main-content">
        <JuryStage
          lang={lang}
          activeCaseId={activeCaseId}
          stage={stage}
          onStageChange={setStage}
          onSelectCase={handleSelectCase}
          onOpenArchives={() => setDrawerOpen(true)}
        />
      </main>

      <CaseDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelectCase={handleSelectCase}
        currentCaseId={activeCaseId}
        lang={lang}
      />

      <PolicyDrawer
        isOpen={policyState.isOpen}
        initialType={policyState.type}
        onClose={() => setPolicyState((prev) => ({ ...prev, isOpen: false }))}
        lang={lang}
      />
    </div>
  );
}
