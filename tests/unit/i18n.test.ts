import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { messageKeys, translate } from '../../src/i18n';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const usedKeys = new Set(
  [...html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g)].map((match) => match[1]),
);
const availableKeys = new Set<string>(messageKeys);

describe('static localization coverage', () => {
  it('has every i18n key referenced by index.html', () => {
    const missing = [...usedKeys].filter((key) => !availableKeys.has(key));
    expect(missing).toEqual([]);
    expect(usedKeys.size).toBeGreaterThan(45);
  });

  it('interpolates variables without losing Chinese or English text', () => {
    expect(translate('zh', 'docTitleSelected', { id: 'hsa04010', name: 'MAPK 信号通路' })).toBe(
      'hsa04010 · MAPK 信号通路 — 人类通路图谱',
    );
    expect(translate('en', 'docTitleSelected', { id: 'hsa04010', name: 'MAPK signaling pathway' })).toBe(
      'hsa04010 · MAPK signaling pathway — Human KEGG Pathway Atlas',
    );
    expect(translate('en', 'searchStatus', { count: 3 })).toContain('3 matches');
  });
});
