const VOTER_ID_KEY = 'untata.voter.id';
const ANSWER_KEY_PREFIX = 'untata.mirror.answer.';

export function getOrCreateVoterId() {
  if (typeof window === 'undefined') return 'anon';
  try {
    let id = localStorage.getItem(VOTER_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(VOTER_ID_KEY, id);
    }
    return id;
  } catch {
    return 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

export function readAnswer(caseId, lang = 'en') {
  if (typeof window === 'undefined') return null;
  try {
    // 语种作用域物理隔离：不同语言有独立的答卷存储
    const scopedRaw = localStorage.getItem(`${ANSWER_KEY_PREFIX}${caseId}.${lang}`);
    if (scopedRaw) {
      const parsed = JSON.parse(scopedRaw);
      if (parsed && typeof parsed.id === 'string') {
        if (parsed.id === 'custom' && !parsed.text) return null;
        return parsed;
      }
    }

    // 兼容历史未带后缀的旧缓存（仅当旧记录语言严格等于当前语言时复用）
    const legacyRaw = localStorage.getItem(ANSWER_KEY_PREFIX + caseId);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (legacyParsed && legacyParsed.lang === lang) {
        if (legacyParsed.id === 'custom' && !legacyParsed.text) return null;
        return legacyParsed;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function writeAnswer(caseId, answer, lang = 'en') {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      ...answer,
      lang,
    };
    localStorage.setItem(`${ANSWER_KEY_PREFIX}${caseId}.${lang}`, JSON.stringify(payload));
  } catch {
    // 存储受限时不影响正常流程
  }
}

export function isValidSaved(saved, caseItem, lang) {
  if (!saved || !caseItem) return false;
  // 严格按语言隔离：如果保存的回答属于其他语言，在当前语言下视为无效
  if (saved.lang && saved.lang !== lang) return false;
  if (saved.id === 'custom') return Boolean(saved.text);
  const options = caseItem.locales?.[lang]?.options || caseItem.locales?.en?.options || [];
  return Boolean(options.some((option) => option.id === saved.id));
}
