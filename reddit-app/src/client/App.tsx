import { useEffect, useState } from 'react';
import { context } from '@devvit/client';
import casesData from '../../data/cases.json';
import { QuestionBubble } from './components/QuestionBubble';
import { GuessPicker } from './components/GuessPicker';
import { ResultCard } from './components/ResultCard';
import { t } from './i18n';
import type { GuessTier, Locale, DailyCase } from '../shared/types';

const LOCALES: Locale[] = ['en', 'zh', 'zh-TW', 'ja'];
const cases = casesData as DailyCase[];

const postData = (context.postData ?? {}) as Record<string, string>;
const day = postData.day ?? new Date().toISOString().slice(0, 10);
const caseId = postData.caseId ?? cases[0]?.id ?? '';
const dailyCase = cases.find((item) => item.id === caseId) ?? cases[0];

export function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [stage, setStage] = useState<'ask' | 'guess' | 'result'>('ask');
  const [text, setText] = useState('');
  const [guess, setGuess] = useState<GuessTier | null>(null);
  const [total, setTotal] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [pct, setPct] = useState(0);
  const [streak, setStreak] = useState(0);
  const [top, setTop] = useState<string[]>([]);

  useEffect(() => {
    fetch(`/api/tally?day=${encodeURIComponent(day)}&caseId=${encodeURIComponent(caseId)}`)
      .then((response) => response.json())
      .then((data: { total: number; revealed: boolean; streak: number; top: string[] }) => {
        setTotal(data.total ?? 0);
        setRevealed(Boolean(data.revealed));
        setStreak(data.streak ?? 0);
        setTop(data.top ?? []);
      })
      .catch(() => undefined);
  }, []);

  const title = dailyCase?.locales[locale]?.title ?? dailyCase?.locales.en.title ?? '';

  const submit = async () => {
    const response = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ day, caseId, locale, text: text.trim(), guess: guess ?? 'some' })
    });
    if (!response.ok) {
      setStage('ask');
      return;
    }
    const data = (await response.json()) as { total: number; revealed: boolean; labelPct: number };
    setTotal(data.total ?? total);
    setRevealed(Boolean(data.revealed));
    setPct(data.labelPct ?? 0);
    const tallyResponse = await fetch(`/api/tally?day=${encodeURIComponent(day)}&caseId=${encodeURIComponent(caseId)}`);
    const tallyData = (await tallyResponse.json()) as { streak: number; top: string[] };
    setStreak(tallyData.streak ?? 0);
    setTop(tallyData.top ?? []);
    setStage('result');
  };

  return (
    <main className="app">
      <div className="locale-switch">
        {LOCALES.map((item) => (
          <button
            key={item}
            type="button"
            className={locale === item ? 'active' : ''}
            onClick={() => setLocale(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <QuestionBubble title={title} />
      <p className="anonymous-note">{t(locale, 'anonymous')}</p>

      {stage === 'ask' && (
        <>
          <input
            className="answer-input"
            maxLength={80}
            value={text}
            placeholder={t(locale, 'placeholder')}
            onChange={(event) => setText(event.target.value)}
          />
          <button
            className="primary"
            type="button"
            disabled={!text.trim()}
            onClick={() => setStage('guess')}
          >
            {t(locale, 'submit')}
          </button>
        </>
      )}

      {stage === 'guess' && (
        <>
          <p className="guess-hint">{t(locale, 'guess')}</p>
          <GuessPicker locale={locale} value={guess} onChange={setGuess} />
          <button className="primary" type="button" onClick={submit}>
            {t(locale, 'submit')}
          </button>
        </>
      )}

      {stage === 'result' && (
        <ResultCard locale={locale} pct={pct} revealed={revealed} count={total} streak={streak} top={top} />
      )}
    </main>
  );
}
