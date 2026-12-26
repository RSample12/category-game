/**
 * What chat apps show with each kind of link. They read a page without running it, so each kind has a page
 * of its own: the build copies index.html to join.html and so on, with these words and picture.
 * It says the same to everyone who opens it: a player's own words never end up in a preview.
 */
export const PREVIEWS = {
  index: {
    image: 'game',
    title: 'Guesswork: the secret card guessing game',
    text: 'Everyone gets a secret card. Ask, rule out, and guess theirs before they guess yours. Play on one phone or online.',
    alt: 'The Guesswork title and four small monsters, each hiding behind a card with a question mark.',
  },
  join: {
    image: 'room',
    title: 'Come play Guesswork with me',
    text: 'Tap to take the other seat. We each get a secret card, and whoever guesses first wins.',
    alt: 'Come play! Two small monsters face off, each hiding behind a card with a question mark.',
  },
  friend: {
    image: 'friend',
    title: 'Be my friend on Guesswork',
    text: 'Say yes and we can send each other the categories we make.',
    alt: 'Be my friend? Two small monsters side by side.',
  },
  category: {
    image: 'category',
    title: 'I made a Guesswork category for you',
    text: 'Look inside, keep a copy and play it. You don’t need to sign in.',
    alt: 'Made for you! Three category cards fanned out.',
  },
};

const attr = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

/** index.html's <!--preview--> filled in for one kind of link. `site` is where it will be served. */
export function previewTags(kind, site) {
  const { image, title, text, alt } = PREVIEWS[kind];
  const home = kind === 'index';
  const og = { type: 'website', site_name: 'Guesswork', title, description: text, image: `${site}/share/${image}.png`, 'image:type': 'image/png', 'image:width': '1200', 'image:height': '630', 'image:alt': alt };
  const twitter = { card: 'summary_large_image', title, description: text, image: og.image, 'image:alt': alt };
  return [
    `<meta name="description" content="${attr(text)}" />`,
    ...Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${attr(v)}" />`),
    ...Object.entries(twitter).map(([k, v]) => `<meta name="twitter:${k}" content="${attr(v)}" />`),
    // The rest have no address of their own to give: apps would drop the code, and show the game's own preview.
    ...(home ? [`<meta property="og:url" content="${site}/" />`, '<link rel="canonical" href="https://playguesswork.app/" />'] : ['<meta name="robots" content="noindex" />']),
  ].join('\n    ');
}

const MARK = /<!--preview-->[\s\S]*?<!--\/preview-->/;

export const sharePreviews = (site) => ({
  name: 'share-previews',
  enforce: 'post',
  // The dev server has no built pages, so it fills them in by address.
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { originalUrl }) => {
      const kind = originalUrl?.match(/^\/(\w+)/)?.[1];
      return html.replace('<!--preview-->', () => `<!--preview-->${previewTags(Object.hasOwn(PREVIEWS, kind ?? '') ? kind : 'index', site)}<!--/preview-->`);
    },
  },
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const page = bundle['index.html'];
      const whole = page.source; // every page starts from this one
      for (const kind of Object.keys(PREVIEWS)) {
        const source = whole.replace(MARK, () => previewTags(kind, site));
        if (kind === 'index') page.source = source;
        else this.emitFile({ type: 'asset', fileName: `${kind}.html`, source });
      }
    },
  },
});
