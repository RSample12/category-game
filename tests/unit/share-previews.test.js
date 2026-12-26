import { expect, test } from 'vitest';
import { PREVIEWS, sharePreviews } from '../../share-previews.js';

test('the build makes a page for each kind of link, each with its own preview', () => {
  const plugin = sharePreviews('https://example.com');
  const bundle = { 'index.html': { source: plugin.transformIndexHtml.handler('<head><!--preview--></head><p>game</p>', {}) } };
  plugin.generateBundle.handler.call({ emitFile: ({ fileName, source }) => { bundle[fileName] = { source }; } }, null, bundle);
  expect(Object.keys(bundle).sort()).toEqual(['category.html', 'friend.html', 'index.html', 'join.html']);
  for (const [kind, { image, title }] of Object.entries(PREVIEWS)) {
    const { source } = bundle[`${kind}.html`];
    expect(source).toContain(`<meta property="og:title" content="${title}" />`);
    expect(source).toContain(`content="https://example.com/share/${image}.png"`);
    expect(source.match(/og:title/g)).toHaveLength(1);
    expect(source).toContain('<p>game</p>');
    expect(source.includes('noindex')).toBe(kind !== 'index');
  }
});
