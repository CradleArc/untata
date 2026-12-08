import type { Locale } from '../shared/types';

const messages: Record<Locale, Record<string, string>> = {
  en: {
    prompt: 'What did they say?',
    placeholder: 'Write the exact line you heard',
    submit: 'Check',
    guess: 'How common is it?',
    rare: 'Rare',
    some: 'Some',
    many: 'Everywhere',
    waiting: 'You are #{count} today',
    result: 'Same group: {pct}%',
    streak: 'Day streak: {count}',
    top: 'Today: {names}',
    anonymous: 'Play with your Reddit account. Your answer is not public.'
  },
  zh: {
    prompt: '他们说了哪一句？',
    placeholder: '写下你听过的那句原话',
    submit: '查看',
    guess: '这句话有多常见？',
    rare: '极少数',
    some: '一些人',
    many: '一大片',
    waiting: '你是今天第 {count} 位',
    result: '同一类的人占 {pct}%',
    streak: '连续 {count} 天',
    top: '今日领先：{names}',
    anonymous: '用 Reddit 账号参与，你的回答不公开。'
  },
  'zh-TW': {
    prompt: '他們說了哪一句？',
    placeholder: '寫下你聽過的那句原話',
    submit: '查看答案',
    guess: '這句話有多常見？',
    rare: '極少數',
    some: '一些人',
    many: '一大片',
    waiting: '你是今天第 {count} 位',
    result: '同一類的人占 {pct}%',
    streak: '連續 {count} 天',
    top: '今日領先：{names}',
    anonymous: '用 Reddit 帳號參與，你的回答不公開。'
  },
  ja: {
    prompt: '相手は何と言った？',
    placeholder: '聞いた言葉をそのまま書く',
    submit: '確認',
    guess: 'この言葉はどれくらい一般的？',
    rare: 'ごく少数',
    some: 'そこそこ',
    many: 'かなり多い',
    waiting: '今日の {count} 人目',
    result: '同じ分類の人は {pct}%',
    streak: '{count} 日連続',
    top: '今日の上位：{names}',
    anonymous: 'Reddit アカウントで参加します。回答は公開されません。'
  }
};

export function t(locale: Locale, key: string, vars: Record<string, string | number> = {}): string {
  const template = messages[locale]?.[key] ?? messages.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}
