export type Locale = 'en' | 'zh' | 'zh-TW' | 'ja';

export type GuessTier = 'rare' | 'some' | 'many';

export interface CaseLocalized {
  title: string;
  options: string[];
}

export interface DailyCase {
  id: string;
  category: 'ex' | 'crush' | 'conflict';
  date: string;
  locales: Record<Locale, CaseLocalized>;
}

export interface Classification {
  labelId: string;
  label: string;
  bucket: string;
}

export interface VoteState {
  day: string;
  caseId: string;
  total: number;
  counts: Record<string, number>;
  submitted: boolean;
  guess: GuessTier | null;
  labelId: string | null;
}
