import { t } from '../i18n';
import type { GuessTier, Locale } from '../../shared/types';

export function GuessPicker({ locale, value, onChange }: {
  locale: Locale;
  value: GuessTier | null;
  onChange: (next: GuessTier) => void;
}) {
  const tiers: GuessTier[] = ['rare', 'some', 'many'];
  return (
    <div className="guess-picker">
      {tiers.map((tier) => (
        <button
          key={tier}
          type="button"
          className={value === tier ? 'active' : ''}
          onClick={() => onChange(tier)}
        >
          {t(locale, tier)}
        </button>
      ))}
    </div>
  );
}
