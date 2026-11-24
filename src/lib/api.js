const TIMEOUT = 8000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  if (typeof fetch !== 'function') throw new ApiError('NO_FETCH', 0);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);

  try {
    const response = await fetch(path, {
      ...options,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new ApiError(data?.error || `HTTP_${response.status}`, response.status);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchTally(caseId, locale = 'en') {
  const params = new URLSearchParams();
  if (caseId) params.set('case', caseId);
  if (locale) params.set('locale', locale);
  const query = params.toString() ? `?${params.toString()}` : '';
  return request(`/api/tally${query}`, { method: 'GET' });
}

export function submitVote({ optionId, voterId, text, locale, caseId }) {
  const payload = { optionId, voterId, locale };
  if (typeof caseId === 'string') payload.caseId = caseId;
  if (typeof text === 'string') payload.text = text;

  return request('/api/vote', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function nominateLine({ caseId, locale, text }) {
  return request('/api/nominate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ caseId, locale, text }),
  });
}
