import { t } from '../i18n';
import type { Locale } from '../../shared/types';

export function ResultCard({ locale, pct, revealed, count, streak, top }: {
  locale: Locale;
  pct: number;
  revealed: boolean;
  count: number;
  streak: number;
  top: string[];
}) {
  return (
    <div className="result-card">
      {revealed
        ? <strong>{t(locale, 'result', { pct })}</strong>
        : <p>{t(locale, 'waiting', { count })}</p>}
      {streak > 0 && <p className="result-meta">{t(locale, 'streak', { count: streak })}</p>}
      {top.length > 0 && (
        <p className="result-meta">{t(locale, 'top', { names: top.join(', ') })}</p>
      )}
    </div>
  );
}
