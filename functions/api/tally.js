import { getContext } from '../_lib/context.js';
import { getTally } from '../_lib/db.js';
import { error, json } from '../_lib/http.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB) return error('DB_NOT_CONFIGURED', 503);

  try {
    const url = new URL(request.url);
    const customCaseId = url.searchParams.get('caseId') || url.searchParams.get('case');
    const rawLocale = url.searchParams.get('locale') || url.searchParams.get('lang') || 'en';
    const safeLocale = ['en', 'zh', 'zh-TW', 'ja'].includes(rawLocale) ? rawLocale : 'en';
    const { day, caseItem } = getContext(new Date(), customCaseId);
    const tally = await getTally(env, day, caseItem.id, safeLocale);
    return json(
      {
        day,
        caseId: caseItem.id,
        locale: safeLocale,
        ...tally,
      },
      200
    );
  } catch (cause) {
    console.error('tally failed', cause);
    return error('TALLY_UNAVAILABLE', 500);
  }
}
