import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { formats, categories, credit } from '../src/query.mjs';
import { names } from '../src/i18n.js';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';

export function languagesCheck(index) {
  assert.deepEqual([...index.languages].sort(), Object.keys(names).sort());
  const ids = new Set();
  for (const e of index.items) {
    assert(!ids.has(e.id) && /^[a-z0-9-]+$/.test(e.id), e.id);
    ids.add(e.id);
    assert(categories.includes(e.category));
    for (const l of index.languages)
      assert(typeof e.label[l] === 'string' && e.label[l].trim(), e.id + ' ' + l);
  }
}
export function csv(index) {
  const headers = [
    'id',
    ...index.languages,
    'category',
    'collection',
    'duration_s',
    'rig',
    'rigHash',
    'joints',
    'matching_endpoints',
    'author',
    'source',
    'license',
    'model_license',
    'attribution',
    ...formats.flatMap((k) => [k + '_url', k + '_sha256']),
  ];
  const quote = (v) => '"' + String(v ?? '').replaceAll('"', '""') + '"';
  const rows = index.items.map((e) => [
    e.id,
    ...index.languages.map((lang) => e.label[lang]),
    e.category,
    e.collection,
    e.duration,
    e.rig,
    e.rigHash,
    e.joints,
    e.endpoints.match,
    e.author,
    e.sourceUrl,
    e.license,
    e.files.model.license,
    credit(index, e),
    ...formats.flatMap((k) =>
      e.files[k] ? [index.base + e.files[k].path, e.files[k].sha256] : ['', ''],
    ),
  ]);
  return [headers, ...rows].map((row) => row.map(quote).join(',')).join('\n') + '\n';
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const index = JSON.parse(await readFile('docs/catalog.json', 'utf8'));
  languagesCheck(index);
  await writeFile('docs/catalog.csv', csv(index));
  await mkdir('docs/data', { recursive: true });
  for (const item of index.items) {
    const files = Object.fromEntries(
      Object.entries(item.files).map(([k, f]) => [k, { ...f, url: index.base + f.path }]),
    );
    await writeFile(
      'docs/data/' + item.id + '.json',
      JSON.stringify(
        { ...item, files, credit: credit(index, item), licenses: index.licenses },
        null,
        2,
      ) + '\n',
    );
  }
  console.log(index.items.length, 'records');
}
