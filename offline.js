import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Every file the game itself needs: not the parts that load later, which are only for rooms and signing in. */
export function filesOf(bundle) {
  const start = Object.values(bundle).find((f) => f.isEntry && f.facadeModuleId?.endsWith('/index.html'));
  const files = new Set();
  const add = (chunk) => {
    if (!chunk || files.has(chunk.fileName)) return;
    files.add(chunk.fileName);
    for (const f of [...(chunk.viteMetadata?.importedCss ?? []), ...(chunk.viteMetadata?.importedAssets ?? [])]) files.add(f);
    for (const name of chunk.imports ?? []) add(bundle[name]);
  };
  add(start);
  return { main: start.fileName, files: [...files].sort().map((f) => `/${f}`) };
}

/** Writes sw.js: offline-worker.js with the list of files. Goes after share-previews, which finishes the page. */
export const offline = {
  name: 'offline',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const { main, files } = filesOf(bundle);
      const worker = readFileSync(new URL('offline-worker.js', import.meta.url), 'utf8');
      const id = createHash('sha256').update(JSON.stringify([files, bundle['index.html'].source, worker])).digest('hex').slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `self.GAME = ${JSON.stringify({ id, main, files })};\n${worker}` });
    },
  },
};
