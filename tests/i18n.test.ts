import { describe, expect, it } from 'vitest';
import { en } from '@/lib/i18n/en';
import { ar } from '@/lib/i18n/ar';

type Dict = Record<string, unknown>;

function leaves(obj: Dict, prefix = ''): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.push([path, value]);
    else if (value && typeof value === 'object') out.push(...leaves(value as Dict, path));
  }
  return out;
}

describe('translation dictionaries', () => {
  it('arabic covers every english key with a non-empty string', () => {
    const enLeaves = new Map(leaves(en as unknown as Dict));
    const arLeaves = new Map(leaves(ar as unknown as Dict));
    for (const key of Array.from(enLeaves.keys())) {
      expect(arLeaves.has(key), `missing arabic key: ${key}`).toBe(true);
      expect((arLeaves.get(key) ?? '').trim().length, `empty arabic key: ${key}`).toBeGreaterThan(0);
    }
  });

  it('arabic strings are actually translated, not copied english', () => {
    const enLeaves = leaves(en as unknown as Dict);
    const arLeaves = new Map(leaves(ar as unknown as Dict));
    // units and proper nouns may legitimately match; anything more indicates untranslated text
    const identical = enLeaves.filter(([key, value]) => arLeaves.get(key) === value);
    const allowed = identical.filter(
      ([, value]) => value.length <= 12 || value.includes('InsuLog')
    );
    expect(identical.length - allowed.length).toBe(0);
  });

  it('no dictionary string recommends an insulin dose', () => {
    for (const [key, value] of [...leaves(en as unknown as Dict)]) {
      expect(value.toLowerCase(), key).not.toMatch(
        /you should take|increase your insulin|decrease your insulin|units? recommended/
      );
    }
  });
});
