const OUTER_QUOTES = /^[“”"'‘’「」『』]+|[“”"'‘’「」『』]+$/g;
const URL_OR_CONTACT = /(https?:\/\/|www\.|@[a-z0-9_.-]+|\d{6,})/i;

export function cleanSampleText(text) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .replace(OUTER_QUOTES, '')
    .trim();
}

export function normalizeCustomText(text) {
  return cleanSampleText(text)
    .toLowerCase()
    .replace(/[\s“”"'‘’「」『』（）()【】[\]{}<>《》，,。.!！?？、；;：:·…—–\-_/\\|]+/g, '');
}

export function isSafeCandidateText(text) {
  const sample = cleanSampleText(text);
  const norm = normalizeCustomText(sample);
  if (norm.length < 2 || sample.length > 100) return false;
  if (URL_OR_CONTACT.test(sample)) return false;
  return true;
}
