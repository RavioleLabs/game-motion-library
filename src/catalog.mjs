import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { search, facet, credit, compare } from './query.mjs';
export const index = JSON.parse(readFileSync(new URL('../docs/catalog.json', import.meta.url), 'utf8'));
const byId = new Map(index.items.map((e) => [e.id, e]));
export const languages = index.languages;
export function record(id) {
  if (!byId.has(id)) throw Error('Unknown motion ID. Search the catalog first.');
  return byId.get(id);
}
export function facets() {
  const a = index.items;
  return {
    version: index.version,
    total: a.length,
    languages,
    matchingEndpoints: a.filter((x) => x.endpoints.match).length,
    hd: a.filter((x) => x.files.hd).length,
    licenses: index.licenses,
    ...Object.fromEntries(
      ['category', 'collection', 'rig', 'author', 'license', 'species'].map((k) => [k, facet(a, k)]),
    ),
  };
}
export function asset(id, format) {
  const item = record(id);
  if (!Object.hasOwn(item.files, format))
    throw Error('Format unavailable for ' + id + '. Choose ' + Object.keys(item.files).join(', ') + '.');
  const file = item.files[format];
  const url = new URL(file.path, index.base);
  if (
    url.origin !== 'https://raviolelabs.github.io' ||
    !url.pathname.startsWith('/game-motion-library/')
  )
    throw Error('Unrecognized catalog origin.');
  return {
    ...file,
    format,
    id,
    url: url.href,
    licenseUrl: index.licenses[file.license],
    credit: credit(index, item, format),
  };
}
export function summary(e, lang = 'en') {
  return {
    id: e.id,
    title: e.label[lang] ?? e.label.en,
    category: e.category,
    duration: e.duration,
    rig: e.rig,
    previewRig: e.previewRig,
    author: e.author,
    motionLicense: e.license,
    modelLicense: e.files.model.license,
    matchingEndpoints: e.endpoints.match,
    hd: !!e.files.hd,
    view: index.base + '?clip=' + e.id + '&lang=' + encodeURIComponent(lang),
    poster: index.base + e.files.poster.path,
  };
}
export function find({ limit = 6, offset = 0, ...filters } = {}) {
  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 30 ||
    !Number.isSafeInteger(offset) ||
    offset < 0
  )
    throw Error('Use a limit of 1 to 30 and a nonnegative offset.');
  if (filters.minSeconds > filters.maxSeconds) throw Error('minSeconds must not exceed maxSeconds.');
  if (filters.lang && !languages.includes(filters.lang))
    throw Error('Choose a language from the catalog.');
  const hits = search(index.items, filters);
  return {
    total: hits.length,
    offset,
    next: offset + limit < hits.length ? offset + limit : null,
    items: hits.slice(offset, offset + limit).map((x) => summary(x, filters.lang)),
  };
}
export function detail(id, lang = 'en') {
  const e = record(id);
  return {
    ...summary(e, lang),
    collection: e.collection,
    rigHash: e.rigHash,
    species: e.species,
    props: e.props,
    joints: e.joints,
    keys: e.keys,
    moving: e.moving,
    channels: e.channels,
    sourceTitle: e.sourceTitle,
    sourceUrl: e.sourceUrl,
    sourceClip: e.sourceClip,
    endpoints: e.endpoints,
    tolerances: index.tolerances,
    maxRotationStepDegrees: e.maxRotationStepDegrees,
    files: Object.fromEntries(Object.keys(e.files).map((k) => [k, asset(id, k)])),
  };
}
export function compareMotions(left, right, lang = 'en') {
  const a = record(left),
    b = record(right);
  return {
    left: summary(a, lang),
    right: summary(b, lang),
    ...compare(a, b),
    leftGaps: a.endpoints,
    rightGaps: b.endpoints,
    note: 'A shared base rig compares joint names, hierarchy and rest transforms. Check extra prop tracks before binding. Matching endpoints do not guarantee a smooth loop.',
  };
}
export function verify(data, info) {
  if (data.length !== info.bytes || createHash('sha256').update(data).digest('hex') !== info.sha256)
    throw Error('Asset integrity check failed for ' + info.id + '.');
}
export async function download(id, format, fetchFn = fetch) {
  const info = asset(id, format);
  const response = await fetchFn(info.url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
  if (!response.ok) throw Error('Asset request failed (HTTP ' + response.status + ').');
  const parts = [];
  let count = 0;
  for await (const b of response.body) {
    count += b.byteLength;
    if (count > info.bytes) throw Error('Asset exceeds its declared size.');
    parts.push(b);
  }
  const data = Buffer.concat(parts);
  verify(data, info);
  return { data, info };
}
export async function save(id, format, folder, fetchFn = fetch) {
  const { data, info } = await download(id, format, fetchFn);
  const file = join(folder, id + '-' + format + '.' + info.path.split('.').at(-1));
  await writeFile(file, data, { flag: 'wx' });
  return { ...info, file };
}
