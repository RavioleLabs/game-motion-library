// MIT · RavioleLabs. Shared by the web explorer, CLI and MCP server.
export const categories = [
  'work',
  'locomotion',
  'agility',
  'flight',
  'combat',
  'dance',
  'animals',
  'social',
  'reactions',
  'daily',
];
export const formats = ['motion', 'model', 'preview', 'poster', 'hd'];

export function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(/œ/g, 'oe')
    .replace(/ß/g, 'ss')
    .replace(/ł/g, 'l')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const vocabulary = [
  [
    'walk|walking|marche|marcher|marcheur|laufen gehen|caminar|andar|paseo|camminare|chód|ходьба|歩く|걷기|行走',
    'walk',
  ],
  [
    'running|run|course|courir|sprint|jog|correr|corrida|corsa|laufen|lauf|rennen|走る|跑步|奔跑|бег',
    'run',
    'sprint',
    'jog',
    'gallop',
  ],
  ['jump|leap|jumping|saut|sauter|bond|salto|saltar|springen|ジャンプ|跳跃', 'jump', 'hop'],
  ['flight|fly|flying|voler|vol|aérien|planer|glide|vuelo|飛行|飞行', 'flight', 'hover', 'lift off'],
  ['boxing|boxing punch|boxe|punch|poing', 'punch', 'hook', 'jab', 'uppercut', 'cross'],
  ['dance|dancing|danse|danser|tanz|bailar|baile|ダンス|跳舞', 'dance'],
  ['wave|waving|coucou|saluer|salut|waving hand|saludo|手を振る', 'greet', 'waving', 'wave'],
  [
    'crafting|smith|blacksmith|forgeron|forger|forge|smithing|enclume|anvil|schmied|herrería|鍛冶|锻造',
    'forge',
  ],
  ['farmer|farm|farming|paysan|ferme|jardin', 'farm', 'plants', 'scythe', 'harvest'],
  ['drum|tambour', 'drum'],
  ['guitar|guitare', 'guitar'],
  ['combat|fight|fighting|bataille', 'combat', 'strike', 'attack'],
  ['épée|epee|saber|sword|katana', 'sword'],
  ['arrow|archer|archery|fleche|arc|bow', 'bow'],
  ['horse|cheval|chevaux|pferd|equine|马', 'horse'],
  ['dog|chien|chiens|canine|hund|perro|犬|狗', 'pug', 'husky', 'shiba'],
  ['animal|animals|animaux|faune|quadruped|quadrupède', 'wild'],
  ['idle|standing|attente|repos|immobile|attendre', 'idle', 'rest'],
  ['mesh|props|accessoire|accessoires', 'has props'],
  ['fishing|fisherman|pêche|pecheur|pêcher', 'fish'],
  ['salto arrière|tonneau|flip', 'roll'],
];
const aliases = new Map(
  vocabulary.flatMap(([patterns, ...terms]) => patterns.split('|').map((k) => [normalize(k), terms])),
);
const collectionFields = (e) => [
  e.id,
  e.category,
  e.collection,
  e.sourceTitle,
  e.sourceClip,
  e.rig,
  e.species,
  e.author,
  e.license,
  ...e.props,
  ...Object.values(e.label),
  e.props.length ? 'has props' : '',
  e.files.hd ? 'hd 1080p' : '',
];
const textCache = new WeakMap();
function searchable(e) {
  if (!textCache.has(e)) textCache.set(e, normalize(collectionFields(e).join(' ')));
  return textCache.get(e);
}
function testQuery(e, q, words, lang) {
  if (!q) return 1;
  const label = normalize(e.label[lang] ?? e.label.en),
    id = normalize(e.id);
  if (q === id) return 500;
  if (q === label) return 440;
  const text = searchable(e);
  if (text.includes(q)) return 180 + Number(label.includes(q)) * 100 + Number(id.endsWith(q)) * 60;
  let score = 0;
  for (const word of words) {
    if (text.includes(word)) score += 8 + Number(label.includes(word)) * 5;
    else if (aliases.get(word)?.some((w) => text.includes(w))) score += 4;
    else return 0;
  }
  return score;
}

export function search(items, filters = {}) {
  const {
    q = '',
    lang = 'en',
    category,
    collection,
    rig,
    rigHash,
    author,
    license,
    matchingEndpoints,
    hd,
    withProps,
    maxSeconds,
    minSeconds,
    sort = 'relevance',
  } = filters;
  const query = normalize(q),
    words = aliases.has(query) ? [query] : query.split(' ');
  const ranked = [];
  for (const item of items) {
    if (
      (category && item.category !== category) ||
      (collection && item.collection !== collection) ||
      (rig && item.rig !== rig) ||
      (rigHash && item.rigHash !== rigHash) ||
      (author && item.author !== author) ||
      (license && item.license !== license) ||
      (matchingEndpoints != null && item.endpoints.match !== matchingEndpoints) ||
      (hd != null && Boolean(item.files.hd) !== hd) ||
      (withProps != null && Boolean(item.props.length) !== withProps) ||
      (maxSeconds != null && item.duration > maxSeconds) ||
      (minSeconds != null && item.duration < minSeconds)
    )
      continue;
    const score = testQuery(item, query, words, lang);
    if (score) ranked.push({ item, score });
  }
  if (sort === 'name')
    ranked.sort((a, b) =>
      (a.item.label[lang] || a.item.label.en).localeCompare(b.item.label[lang] || b.item.label.en, lang),
    );
  else if (sort === 'duration') ranked.sort((a, b) => a.item.duration - b.item.duration);
  else if (sort === 'longest') ranked.sort((a, b) => b.item.duration - a.item.duration);
  else ranked.sort((a, b) => b.score - a.score);
  return ranked.map((r) => r.item);
}

export function facet(items, field) {
  const values = new Map();
  for (const e of items) {
    const k = e[field];
    if (k != null) values.set(k, (values.get(k) ?? 0) + 1);
  }
  return Object.fromEntries([...values].sort((a, b) => b[1] - a[1]));
}
export function credit(index, item, format = 'model') {
  const by = item.author === 'RavioleLabs',
    motion = format === 'motion';
  const source = `${item.label.en} (${item.id}) · ${item.author}, ${item.sourceTitle}, ${item.sourceUrl}`;
  const track = `${source} · ${item.license} ${index.licenses[item.license]}`;
  if (motion) return track + (by ? ' · ' + index.base + '?clip=' + item.id : '');
  const model = item.species ? 'Animal' : 'Base mannequin';
  const base = model + ' by Quaternius · CC0 1.0 · ' + item.modelSource;
  const work = item.species
    ? 'Scene preparation and renders'
    : 'Mannequin finish, adaptation and renders';
  return (
    track +
    ' · ' +
    base +
    ' · ' +
    work +
    ' by RavioleLabs · CC BY 4.0 ' +
    index.licenses['CC-BY-4.0'] +
    ' · ' +
    index.base +
    '?clip=' +
    item.id
  );
}
export function compare(first, second) {
  return {
    sameBaseRig: first.rigHash === second.rigHash,
    sameTracks: first.fingerprint === second.fingerprint,
    secondsDelta: Number((second.duration - first.duration).toFixed(6)),
    addedProps: second.props.filter((p) => !first.props.includes(p)),
    removedProps: first.props.filter((p) => !second.props.includes(p)),
  };
}
