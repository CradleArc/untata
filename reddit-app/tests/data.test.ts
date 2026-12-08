import { describe, it, expect } from 'vitest';
import taxonomy from '../data/taxonomy.json';
import cases from '../data/cases.json';

describe('data assets', () => {
  it('taxonomy has 16 labels with four locales', () => {
    expect(taxonomy.labels).toHaveLength(16);
    for (const item of taxonomy.labels) {
      expect(Object.keys(item.labels).sort()).toEqual(['en', 'ja', 'zh', 'zh-TW']);
    }
  });

  it('cases all have four localized prompts and 22 options', () => {
    expect(cases.length).toBeGreaterThan(0);
    for (const item of cases) {
      expect(Object.keys(item.locales).sort()).toEqual(['en', 'ja', 'zh', 'zh-TW']);
      for (const locale of Object.values(item.locales)) {
        expect(locale.title.length).toBeGreaterThan(0);
        expect(locale.options).toHaveLength(22);
      }
    }
  });
});
