import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ALSO, KEPT, trim } from '../../trim-icons.js';

const sources = readdirSync('src', { recursive: true })
  .filter((f) => f.endsWith('.jsx'))
  .map((f) => readFileSync(`src/${f}`, 'utf8'));

test('the build keeps every icon weight the game uses, and no others', () => {
  const used = {};
  for (const code of sources) {
    for (const [, icon, attributes] of code.matchAll(/<([A-Z]\w+)([^>]*?\sweight=[^>]*)>/g)) {
      if (icon === 'Glyph') continue; // Icon.jsx: always duotone
      for (const [, weight] of attributes.matchAll(/['"](bold|duotone|fill|light|regular|thin)['"]/g)) if (weight !== KEPT) (used[icon] ??= new Set()).add(weight);
    }
  }
  expect(Object.fromEntries(Object.entries(used).sort().map(([icon, weights]) => [icon, [...weights]]))).toEqual(ALSO);
});

test('icons are only drawn with a weight: the default one is left out of the build', () => {
  for (const code of sources) {
    const icons = code.match(/import \{([^}]*)\} from '@phosphor-icons\/react'/)?.[1].split(',').map((x) => x.trim().split(' as ').at(-1)).filter(Boolean) ?? [];
    for (const icon of icons) for (const [tag] of code.matchAll(new RegExp(`<${icon}\\b[^>]*>`, 'g'))) expect(tag).toContain('weight=');
  }
});

test('trimming takes out whole weights and nothing else', () => {
  const file = (name) => readFileSync(`node_modules/@phosphor-icons/react/dist/defs/${name}.es.js`, 'utf8');
  const weights = (code) => [...code.matchAll(/^ {4}"(\w+)",$/gm)].map((m) => m[1]);
  expect(weights(trim(file('Heart'), 'Heart'))).toEqual(['duotone', 'fill']);
  expect(weights(trim(file('House'), 'House'))).toEqual(['duotone']);
  expect(() => trim('something else', 'House')).toThrow('expected 6 weights');
});
