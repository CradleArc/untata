import { cleanSampleText, isSafeCandidateText, normalizeCustomText } from '../../src/lib/custom-lines.js';
import { getContext } from '../_lib/context.js';
import { nominateCustomLine } from '../_lib/db.js';
import { error, json } from '../_lib/http.js';

const LOCALES = new Set(['en', 'zh', 'zh-TW', 'ja']);

export async function onRequestPost({ request, env }) {
  if (!env.DB) return error('DB_NOT_CONFIGURED', 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return error('INVALID_JSON');
  }

  const { caseId, locale, text } = body || {};
  const safeLocale = LOCALES.has(locale) ? locale : 'en';

  if (typeof text !== 'string' || !isSafeCandidateText(text)) {
    return error('INVALID_TEXT');
  }

  const { caseItem } = getContext(new Date(), caseId);

  try {
    await nominateCustomLine(env, {
      caseId: caseItem.id,
      locale: safeLocale,
      category: caseItem.category,
      normalizedText: normalizeCustomText(text),
      sampleText: cleanSampleText(text),
    });
    return json({ ok: true });
  } catch (cause) {
    console.error('nominate failed', cause);
    return error('NOMINATE_UNAVAILABLE', 500);
  }
}
