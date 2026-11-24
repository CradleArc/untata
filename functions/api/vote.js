import { classify } from '../../src/lib/classify.js';
import { cleanSampleText, isSafeCandidateText, normalizeCustomText } from '../../src/lib/custom-lines.js';
import { getContext } from '../_lib/context.js';
import { getTally, hashVoter, recordCustomLine, upsertVote } from '../_lib/db.js';
import { error, json } from '../_lib/http.js';

const LOCALES = new Set(['en', 'zh', 'zh-TW', 'ja']);
const MAX_TEXT = 120;

export async function onRequestPost({ request, env }) {
  if (!env.DB) return error('DB_NOT_CONFIGURED', 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return error('INVALID_JSON');
  }

  const { optionId, voterId, text, locale, caseId } = body || {};
  const safeLocale = LOCALES.has(locale) ? locale : 'en';

  if (typeof voterId !== 'string' || voterId.length < 8 || voterId.length > 128) {
    return error('INVALID_VOTER');
  }

  const { day, caseItem } = getContext(new Date(), caseId);
  const option = caseItem.locales.en.options.find((entry) => entry.id === optionId);
  const isCustom = optionId === 'custom';

  if (!isCustom && !option) return error('INVALID_OPTION');

  let bucketId = optionId;
  let labelId = null;
  let label = null;
  let confidence = isCustom ? 0 : 1;

  if (isCustom) {
    if (typeof text !== 'string' || !text.trim()) return error('TEXT_REQUIRED');
    if (text.trim().length > MAX_TEXT) return error('TEXT_TOO_LONG');

    const match = classify(text.trim(), {
      locale: safeLocale,
      caseId: caseItem.id,
      category: caseItem.category,
    });
    if (match) {
      labelId = match.labelId;
      label = match.label;
      confidence = match.confidence;
      bucketId =
        (match.caseId === caseItem.id || match.categoryId === caseItem.category) && match.optionId
          ? match.optionId
          : 'custom';
    } else {
      bucketId = 'custom';
    }
  } else {
    labelId = `${caseItem.id}:${optionId}`;
    label =
      caseItem.locales[safeLocale]?.options.find((entry) => entry.id === optionId)?.tag ||
      option.tag;
  }

  try {
    const voterHash = await hashVoter(voterId, env.VOTER_SALT);
    await upsertVote(env, {
      day,
      caseId: caseItem.id,
      locale: safeLocale,
      bucketId,
      labelId,
      voterHash,
    });

    if (isCustom && bucketId === 'custom' && isSafeCandidateText(text)) {
      try {
        await recordCustomLine(env, {
          caseId: caseItem.id,
          locale: safeLocale,
          category: caseItem.category,
          normalizedText: normalizeCustomText(text),
          sampleText: cleanSampleText(text),
        });
      } catch (e) {
        console.warn('custom_lines record skipped', e);
      }
    }

    const tally = await getTally(env, day, caseItem.id, safeLocale);
    return json({
      day,
      caseId: caseItem.id,
      locale: safeLocale,
      ...tally,
      bucketId,
      labelId,
      label,
      confidence,
    });
  } catch (cause) {
    console.error('vote failed', cause);
    return error('VOTE_UNAVAILABLE', 500);
  }
}
