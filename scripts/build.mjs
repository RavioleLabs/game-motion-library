import { build } from 'esbuild';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { languagesCheck } from './catalog.mjs';
const index = JSON.parse(await readFile('docs/catalog.json', 'utf8'));
languagesCheck(index);
await mkdir('docs/fonts', { recursive: true });
const parts = [];
for (const name of ['manrope', 'space-grotesk', 'ibm-plex-mono']) {
  const variable = name !== 'ibm-plex-mono';
  const folder = 'node_modules/@fontsource' + (variable ? '-variable' : '') + '/' + name;
  await copyFile(
    folder + '/files/' + name + '-latin-' + (variable ? 'wght' : '500') + '-normal.woff2',
    'docs/fonts/' + name + '.woff2',
  );
  parts.push(name + '\n' + (await readFile(folder + '/LICENSE', 'utf8')));
}
parts.push('Three.js\n' + (await readFile('node_modules/three/LICENSE', 'utf8')));
await writeFile(
  'docs/NOTICES.txt',
  parts
    .join('\n\n')
    .replace(/[ \t]+$/gm, '')
    .trim() + '\n',
);
await build({
  entryPoints: ['src/app.js'],
  outdir: 'docs',
  entryNames: 'app',
  chunkNames: 'viewer',
  format: 'esm',
  splitting: true,
  bundle: true,
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
  banner: { js: '/*! Raviole Motion · MIT · Third-party licenses in NOTICES.txt */' },
});
