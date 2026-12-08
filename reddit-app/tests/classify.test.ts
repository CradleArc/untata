import { describe, it, expect } from 'vitest';
import { classify } from '../src/server/classify';

describe('classify', () => {
  it('normalizes and matches an English alias', () => {
    const result = classify('I am really swamped at work', 'en');
    expect(result?.labelId).toBe('topic:busy');
  });

  it('matches a Chinese alias with punctuation', () => {
    const result = classify('最近太忙，压力很大……', 'zh');
    expect(result?.labelId).toBe('topic:busy');
  });

  it('returns null below threshold', () => {
    expect(classify('xylophone quantum banana asteroid', 'en')).toBeNull();
  });

  it('maps to bucket other when unmatched', () => {
    expect(classify('xylophone quantum banana asteroid', 'en')).toBeNull();
  });
});
