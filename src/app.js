import { categories, credit, facet, search } from './query.mjs';
import { text, names } from './i18n.js';
import { icon } from './icons.js';
const $ = (id) => document.getElementById(id);
const all = (selector) => [...document.querySelectorAll(selector)];
const esc = (s) =>
  String(s ?? '').replace(
    /[<>"'&]/g,
    (k) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[k],
  );
const mobile = matchMedia('(max-width:800px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const url = new URL(location.href);
const read = (key, defaultValue) => {
  try {
    return JSON.parse(localStorage.getItem('rm1-' + key)) ?? defaultValue;
  } catch {
    return defaultValue;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem('rm1-' + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
const currentLanguage = url.searchParams.get('lang') || read('lang', navigator.language.slice(0, 2));
let lang = Object.hasOwn(names, currentLanguage) ? currentLanguage : 'en';
const t = (k) => text(k, lang);
const saved = new Set([read('saved', [])].flat().filter((x) => typeof x === 'string'));
let index,
  selected,
  results = [],
  activeGroup = '',
  onlySaved = false,
  limit = 36,
  dialogName,
  toastId;
const form = { rig: '', author: '', license: '', duration: '', seam: false, props: false, hd: false };
const length = (s) => s.toFixed(2) + 's';
const formatSize = (bytes) =>
  bytes >= 1e6 ? (bytes / 1e6).toFixed(2) + ' MB' : (bytes / 1e3).toFixed(1) + ' kB';
const group = (e) =>
  e.collection === 'wild'
    ? 'Wild'
    : e.collection === 'kay'
      ? 'KayKit'
      : e.collection.startsWith('ual')
        ? e.collection.toUpperCase()
        : e.sourceTitle;
const pressed = (id, b) => $(id).setAttribute('aria-pressed', String(b));
const tip = (element, name) => {
  element.title = t(name);
  element.setAttribute('aria-label', t(name));
  element.dataset.tip = name;
};
function options(id, map, value) {
  const select = $(id);
  select.replaceChildren(
    ...Object.entries(map).map(([key, title]) => new Option(title, key, false, key === value)),
  );
}
function translate() {
  document.documentElement.lang = lang === 'fr' ? 'fr' : 'en';
  for (const el of all('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of all('[data-tip]')) tip(el, el.dataset.tip);
  $('query').placeholder = t('search');
  for (const [id, k] of [
    ['query', 'search'],
    ['canvas', 'scene'],
    ['speed', 'speed'],
    ['scrub', 'scrub'],
    ['sort', 'sort'],
    ['categories', 'categories'],
  ])
    $(id).setAttribute('aria-label', t(k));
  options(
    'lang',
    Object.fromEntries(index.languages.map((l) => [l, mobile.matches ? l.toUpperCase() : names[l]])),
    lang,
  );
  $('lang').title = names[lang];
  const prior = $('sort').value || 'relevance';
  options(
    'sort',
    { relevance: t('relevance'), name: t('name'), duration: t('asc'), longest: t('desc') },
    prior,
  );
  for (const key of ['rig', 'author', 'license']) {
    const values = Object.entries(facet(index.items, key)).map(([k, n]) => [k, `${k} (${n})`]);
    options(key, { '': t('all'), ...Object.fromEntries(values) }, form[key]);
  }
  options(
    'duration',
    { '': t('all'), lt1: '< 1 s', lt2: '< 2 s', lt4: '< 4 s', gt4: '≥ 4 s' },
    form.duration,
  );
  $('total').textContent = index.items.length;
  $('categories').innerHTML = ['all', ...categories]
    .map((k) => `<button data-group="${k}" aria-pressed="false">${esc(t(k))}</button>`)
    .join('');
  if (selected) showDetails();
}
function filters() {
  return {
    q: $('query').value,
    lang,
    category: activeGroup,
    sort: $('sort').value,
    rig: form.rig,
    author: form.author,
    license: form.license,
    matchingEndpoints: form.seam || undefined,
    withProps: form.props || undefined,
    hd: form.hd || undefined,
    ...(form.duration.startsWith('lt')
      ? { maxSeconds: Number(form.duration.slice(2)) - 1e-7 }
      : form.duration === 'gt4'
        ? { minSeconds: 4 }
        : {}),
  };
}
function toggleFilters(on) {
  $('extra').hidden = !on;
  $('filters').setAttribute('aria-expanded', String(on));
}
function reset() {
  $('query').value = '';
  $('sort').value = 'relevance';
  activeGroup = '';
  onlySaved = false;
  for (const key of Object.keys(form)) {
    if (typeof form[key] === 'string') $(key).value = form[key] = '';
    else $(key).checked = form[key] = false;
  }
  $('categories').scrollLeft = 0;
  toggleFilters(false);
  refresh();
}
function refresh() {
  limit = 36;
  results = search(onlySaved ? index.items.filter((x) => saved.has(x.id)) : index.items, filters());
  $('results').textContent =
    results.length + ' ' + t(results.length === 1 ? 'clip' : 'clips') + (onlySaved ? ' ★' : '');
  for (const b of all('[data-group]'))
    b.setAttribute('aria-pressed', String(b.dataset.group === (activeGroup || 'all')));
  $('filters').classList.toggle('on', Object.values(form).some(Boolean));
  pressed('saved', onlySaved);
  $('list').scrollTop = 0;
  $('grid').replaceChildren();
  cards(0);
  $('empty').hidden = !!results.length;
  $('empty').querySelector('p').textContent = t(onlySaved && !saved.size ? 'savedEmpty' : 'hint');
  $('prev').disabled = $('next').disabled = !results.length;
}
function cards(from) {
  const html = results
    .slice(from, limit)
    .map((e) => {
      const label = esc(e.label[lang]),
        active = e.id === selected?.id;
      return `<button type="button" class="card" data-id="${e.id}" data-color="${e.collection}" aria-current="${active}" title="${label} · ${esc(group(e))}">
   <span class="art"><img loading="lazy" decoding="async" src="${e.files.poster.path}" alt="">
    <span class="is-active" ${active ? '' : 'hidden'}>${icon('check')}</span><span class="is-saved" ${saved.has(e.id) ? '' : 'hidden'}>${icon('bookmark')}</span>
   </span><span class="caption"><strong lang="${lang}">${label}</strong><small><span>${esc(group(e))}</span><span class="len">${length(e.duration)}</span></small></span></button>`;
    })
    .join('');
  $('grid').insertAdjacentHTML('beforeend', html);
  $('grid').setAttribute('aria-busy', 'false');
  $('more').hidden = results.length <= limit;
}
function addPage() {
  const from = limit;
  limit += 36;
  cards(from);
}
function showDetails() {
  const e = selected;
  $('collection').textContent = group(e) + ' / ' + t(e.category);
  const title = $('clip-name');
  title.textContent = e.label[lang];
  title.lang = lang;
  title.classList.toggle('long', title.textContent.length > 16);
  $('info').innerHTML = [
    ['rig', e.rig],
    ['matchShort', t(e.endpoints.match ? 'yes' : 'no')],
    ['license', e.license === 'CC0-1.0' ? 'CC0' : 'CC BY 4.0'],
  ]
    .map(([k, v]) => `<div><span>${t(k)}</span><b>${esc(v)}</b></div>`)
    .join('');
  document.title = e.label[lang] + ' · Raviole Motion';
  pressed('mark', saved.has(e.id));
  for (const card of all('.card')) {
    const current = card.dataset.id === e.id;
    card.setAttribute('aria-current', String(current));
    card.querySelector('.is-active').hidden = !current;
    card.querySelector('.is-saved').hidden = !saved.has(card.dataset.id);
  }
  $('fallback').alt = e.label[lang];
}
function select(e, { mobileView = true, scroll = false, historyMode = 'replaceState' } = {}) {
  if (!e) return;
  if (mobileView && mobile.matches) document.body.classList.add('mobile-view');
  const old = selected;
  selected = e;
  if (scroll) {
    const i = results.indexOf(e);
    while (i >= limit) addPage();
  }
  showDetails();
  const u = new URL(location.href);
  if (!mobile.matches || document.body.classList.contains('mobile-view'))
    u.searchParams.set('clip', e.id);
  u.searchParams.set('lang', lang);
  if (historyMode) history[historyMode]({}, '', u);
  if (old !== selected) load(e);
  else resize();
  if (scroll) document.querySelector('.card[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
}
function step(n) {
  if (!results.length) return;
  const i = results.indexOf(selected);
  select(results[i < 0 ? 0 : (i + n + results.length) % results.length], { scroll: true });
}
function back() {
  if (document.body.classList.contains('large')) expand();
  document.body.classList.remove('mobile-view');
  const u = new URL(location.href);
  u.searchParams.delete('clip');
  history.replaceState({}, '', u);
  document.querySelector('.card[aria-current="true"]')?.focus({ preventScroll: true });
}
function toggleBookmark() {
  const id = selected.id;
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  if (!store('saved', [...saved])) toast(t('savedProblem'));
  showDetails();
  if (onlySaved) refresh();
}
function toast(message) {
  clearTimeout(toastId);
  $('toast').hidden = false;
  $('toast').textContent = message;
  toastId = setTimeout(() => {
    $('toast').hidden = true;
  }, 2200);
}
async function copy(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    if (button) {
      const original = button.innerHTML;
      button.classList.add('copied');
      button.innerHTML = icon('check');
      setTimeout(() => {
        button.classList.remove('copied');
        button.innerHTML = original;
      }, 1400);
    } else toast(t('copied'));
  } catch {
    const area = document.createElement('textarea');
    area.value = value;
    const holder = $('dialog').open ? $('content') : document.body;
    holder.append(area);
    area.select();
    if (document.execCommand('copy')) {
      area.remove();
      toast(t('copied'));
    } else {
      area.setAttribute('aria-label', t('copyFail'));
      toast(t('copyFail'));
    }
  }
}
let scene,
  ready = false,
  playing = !reduced,
  repeat = true,
  progress = 0,
  mode = 'loading',
  previous = 0,
  drag,
  loadingId = 0,
  request,
  visible = true;
const media = $('video');
function dirty() {
  previous = 0;
  if (ready && mode === '3d') scene.draw(progress);
}
function resize() {
  if (!scene) return;
  const box = $('scene').getBoundingClientRect();
  if (box.width < 2 || box.height < 2) return;
  scene.size(Math.round(box.width), Math.round(box.height), Math.min(2, devicePixelRatio));
  dirty();
}
function orient() {
  if (!scene) return;
  const c = Math.cos(scene.yaw),
    s = Math.sin(scene.yaw),
    h = Math.cos(scene.pitch),
    v = Math.sin(scene.pitch);
  for (const [key, x, y] of [
    ['X', c, s * v],
    ['Y', 0, -h],
    ['Z', -s, c * v],
  ]) {
    $('axis' + key).setAttribute('d', `M30 30l${18 * x} ${18 * y}`);
    $('a' + key).setAttribute('x', 30 + 27 * x);
    $('a' + key).setAttribute('y', 30 + 27 * y + (key === 'Z' && Math.abs(v) < 0.35 ? 6 : 0));
  }
}
function rotate(dx, dy) {
  if (!scene) return;
  scene.yaw += dx;
  scene.pitch = clamp(scene.pitch + dy, -1.25, 1.25);
  orient();
  dirty();
}
function zoom(f) {
  if (scene) {
    scene.zoom = clamp(scene.zoom * f, 0.48, 3.8);
    dirty();
  }
}
function expand() {
  const on = document.body.classList.toggle('large');
  pressed('expand', on);
  tip($('expand'), on ? 'restore' : 'expand');
  $('expand').innerHTML = icon(on ? 'shrink' : 'expand');
  resize();
}
function updateBar() {
  $('timeline').style.setProperty('--progress', progress * 100 + '%');
  $('clock').textContent = (selected.duration * progress).toFixed(2);
  $('scrub').value = String(Math.round(progress * 1000));
  $('scrub').setAttribute('aria-valuetext', $('clock').textContent + ' s');
}
function play(on) {
  playing = on;
  $('play').innerHTML = icon(playing ? 'pause' : 'play');
  tip($('play'), playing ? 'pause' : 'play');
  if (playing && progress >= 1) seek(0);
  if (mode === 'video' && ready) {
    if (on && visible) media.play().catch(() => play(false));
    else media.pause();
  }
  previous = 0;
}
function seek(f) {
  progress = clamp(f, 0, 1);
  if (mode === 'video' && ready) media.currentTime = progress * media.duration;
  updateBar();
  dirty();
}
function animate(now) {
  if (playing && ready && visible && selected) {
    if (mode === '3d') {
      progress += previous
        ? (Math.min(0.1, (now - previous) / 1000) * Number($('speed').value)) / scene.duration
        : 0;
      if (progress >= 1) {
        progress = repeat ? progress % 1 : 1;
        if (!repeat) play(false);
      }
      scene.draw(progress);
    } else if (mode === 'video' && media.duration)
      progress = clamp(media.currentTime / media.duration, 0, 1);
    updateBar();
  }
  previous = now;
  requestAnimationFrame(animate);
}
function viewMode(type) {
  mode = type;
  $('canvas').hidden = type !== '3d';
  media.hidden = type !== 'video';
  $('fallback').hidden = type === 'video' || type === '3d';
  document.querySelector('.axes').hidden = type !== '3d';
  document.querySelector('.view-tools').hidden = type !== '3d';
  document.querySelector('.guide').hidden = type !== '3d';
  $('status').hidden = type !== 'error' && type !== 'loading';
  $('status').textContent = t(type === 'error' ? 'offline' : 'loading');
  $('play').disabled = $('scrub').disabled = type === 'error';
}
async function load(e) {
  const id = ++loadingId;
  request?.abort();
  request = new AbortController();
  if (scene) scene.serial++;
  ready = false;
  media.pause();
  media.onloadedmetadata = null;
  media.onerror = null;
  viewMode('loading');
  $('fallback').src = e.files.poster.path;
  $('strip').src = 'strips/' + e.id + '.webp';
  $('end').textContent = e.duration.toFixed(2);
  progress = 0;
  updateBar();
  try {
    const [{ Stage }, response] = await Promise.all([
      import('./viewer.js'),
      fetch(e.files.model.path, { signal: request.signal }),
    ]);
    if (!response.ok) throw Error('Missing GLB');
    const bytes = await response.arrayBuffer();
    if (loadingId !== id) return;
    scene ??= new Stage($('canvas'));
    resize();
    if (!(await scene.load(bytes, { angle: e.angle, display: e.display })) || loadingId !== id) return;
    ready = true;
    viewMode('3d');
    orient();
    resize();
    seek(reduced && !playing ? 0.33 : progress);
    play(playing);
  } catch (err) {
    if (id !== loadingId || err.name === 'AbortError') return;
    media.onloadedmetadata = () => {
      if (id !== loadingId) return;
      ready = true;
      viewMode('video');
      media.loop = repeat;
      media.playbackRate = Number($('speed').value);
      seek(playing ? 0 : 0.33);
      play(playing);
    };
    media.onerror = () => {
      if (id === loadingId) {
        ready = false;
        viewMode('error');
      }
    };
    media.src = e.files.preview.path;
    media.load();
  }
}
const external = (href, title) =>
  `<a href="${esc(href)}" rel="noopener" target="_blank">${esc(title)}</a>`;
const snippet = (value, cls = 'snippet') =>
  `<div class="${cls}"><code>${esc(value)}</code><button class="icon" data-copy title="${t('copy')}" aria-label="${t('copy')}">${icon('copy')}</button></div>`;
const head = (k) => `<h3>${t(k)}</h3>`;
const para = (k) => `<p>${t(k)}</p>`;
const licenseLink = (license) => external(index.licenses[license], license);
function showDialog(kind) {
  dialogName = kind;
  const e = selected;
  $('dialog-title').textContent = t(
    { connect: 'connect', detail: 'details', files: 'download', license: 'rights' }[kind],
  );
  const info = `<p><b>${esc(e.label[lang])}</b> · ${esc(e.author)} · ${licenseLink(e.license)}</p>`;
  const attribution = head('credit') + snippet(credit(index, e), 'credit');
  if (kind === 'files') {
    const assets = ['model', 'motion', 'hd', 'preview', 'poster']
      .filter((k) => e.files[k])
      .map((k) => {
        const f = e.files[k],
          kind = k === 'motion' ? 'bones' : k === 'model' ? 'box' : k === 'poster' ? 'camera' : 'clip';
        return `<a class="download" href="${f.path}" download="${e.id}-${k}.${f.path.split('.').at(-1)}">
      ${icon(kind)}<div><strong>${t(k)}</strong><span>${f.path.split('.').at(-1).toUpperCase()}${f.height ? ' · ' + f.height + ' px' : ''} · ${formatSize(f.bytes)} · ${f.license}</span></div>${icon('download')}</a>`;
      })
      .join('');
    $('content').innerHTML = info + para('native') + assets + attribution;
  } else if (kind === 'detail') {
    const table = [
      ['group', esc(e.sourceTitle)],
      ['source', external(e.sourceUrl, e.author)],
      ['moreInfo', esc(e.sourceClip)],
      ['duration', e.duration + ' s'],
      ['rig', e.rig],
      ['rigHash', e.rigHash],
      ['num', e.joints],
      ['moving', e.moving + ' / ' + e.channels],
      ['keyCount', e.keys],
      ['props', esc(e.props.join(', ')) || '∅'],
      ['rotation', Number(e.endpoints.rotationDegrees.toFixed(4)) + '°'],
      ['shift', Number(e.endpoints.translation.toFixed(5))],
      ['scale', Number(e.endpoints.scale.toFixed(5))],
    ];
    $('content').innerHTML =
      info +
      snippet(e.id) +
      `<dl>${table.map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join('')}</dl>` +
      para('matchHelp') +
      `<div class="link-row"><button class="primary" data-compatible>${t('compatible')}</button><a class="secondary" href="data/${e.id}.json" download>JSON</a></div>` +
      attribution;
  } else if (kind === 'license') {
    $('content').innerHTML =
      head('license') +
      para('rightsMotion') +
      para('rightsThird') +
      `<p>${licenseLink('CC-BY-4.0')} · ${licenseLink('CC0-1.0')} · ${external(index.repository + '/blob/main/ASSETS.md', 'Credits')}</p>` +
      para('rightsCode') +
      `<p>${external(index.repository + '/blob/main/LICENSE', 'MIT')} · ${external('NOTICES.txt', 'OFL / Three.js')}</p>` +
      attribution;
  } else if (kind === 'connect') {
    const command =
      'npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp';
    const config = JSON.stringify(
      {
        mcpServers: {
          motion: {
            command: 'npx',
            args: [
              '--yes',
              '--package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz',
              'motion-mcp',
            ],
          },
        },
      },
      null,
      2,
    );
    $('content').innerHTML =
      para('assistant') +
      snippet(config) +
      head('terminal') +
      snippet(command + ' search "' + e.label[lang] + '" --limit 3') +
      head('install') +
      snippet('npx skills add RavioleLabs/game-motion-library --skill raviole-motion') +
      head('prompt') +
      snippet(t('example')) +
      head('data') +
      para('labelNote') +
      `<div class="link-row"><a class="secondary" href="catalog.json" download>JSON</a><a class="secondary" href="catalog.csv" download>CSV</a><a class="secondary" href="https://github.com/RavioleLabs/game-motion-library#mcp" target="_blank" rel="noopener">MCP ${icon('external')}</a></div>`;
  }
  if (!$('dialog').open) $('dialog').showModal();
  $('dialog').scrollTop = 0;
}
function bind() {
  for (const el of all('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
  mobile.addEventListener('change', () => {
    translate();
    refresh();
    resize();
  });
  $('saved').onclick = () => {
    onlySaved = !onlySaved;
    refresh();
  };
  $('filters').onclick = () => toggleFilters($('extra').hidden);
  $('clear').onclick = reset;
  $('query').oninput = refresh;
  $('sort').onchange = refresh;
  for (const key of Object.keys(form))
    $(key).onchange = () => {
      form[key] = typeof form[key] === 'string' ? $(key).value : $(key).checked;
      refresh();
    };
  $('lang').onchange = () => {
    lang = $('lang').value;
    store('lang', lang);
    translate();
    refresh();
    const u = new URL(location.href);
    u.searchParams.set('lang', lang);
    history.replaceState({}, '', u);
  };
  $('categories').onclick = (ev) => {
    const b = ev.target.closest('[data-group]');
    if (!b) return;
    activeGroup = b.dataset.group === 'all' ? '' : b.dataset.group;
    refresh();
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const rail = $('categories');
  rail.onscroll = () =>
    $('next-tags').classList.toggle('end', rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 3);
  $('next-tags').onclick = () => {
    if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 3) rail.scrollLeft = 0;
    else rail.scrollLeft += rail.clientWidth * 0.8;
  };
  $('grid').onclick = (ev) => {
    const card = ev.target.closest('[data-id]');
    if (card)
      select(
        results.find((e) => e.id === card.dataset.id),
        { historyMode: mobile.matches ? 'pushState' : 'replaceState' },
      );
  };
  $('more').onclick = addPage;
  $('list').onscroll = () => {
    const el = $('list');
    if (!el.offsetHeight || limit >= results.length) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 200) addPage();
  };
  $('play').onclick = () => play(!playing);
  $('speed').onchange = () => (media.playbackRate = Number($('speed').value));
  $('loop').onclick = () => {
    repeat = !repeat;
    media.loop = repeat;
    pressed('loop', repeat);
  };
  media.onended = () => {
    progress = 1;
    updateBar();
    play(false);
  };
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('scrub').oninput = () => {
    play(false);
    seek(+$('scrub').value / 1000);
  };
  $('home').onclick = () => {
    scene?.reset();
    orient();
    dirty();
  };
  $('plus').onclick = () => zoom(1.2);
  $('minus').onclick = () => zoom(1 / 1.2);
  $('bones').onclick = () => {
    if (scene) {
      scene.bones(!scene.skeletonVisible);
      pressed('bones', scene.skeletonVisible);
      dirty();
    }
  };
  $('mark').onclick = toggleBookmark;
  $('expand').onclick = expand;
  $('share').onclick = () => copy(new URL('?clip=' + selected.id + '&lang=' + lang, location.href).href);
  const canvas = $('canvas');
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    rotate((drag.x - e.clientX) * 0.011, (e.clientY - drag.y) * 0.009);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.001));
  };
  canvas.onkeydown = (e) => {
    const delta = {
      ArrowLeft: [-0.16, 0],
      ArrowRight: [0.16, 0],
      ArrowUp: [0, 0.12],
      ArrowDown: [0, -0.12],
    }[e.key];
    if (delta) {
      e.preventDefault();
      rotate(...delta);
    }
  };
  document.addEventListener('keydown', (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      $('dialog').open ||
      e.target.matches('input,select,textarea')
    )
      return;
    if (e.key === '/' && !document.body.classList.contains('large')) {
      e.preventDefault();
      back();
      $('query').focus();
    }
    if (e.code === 'Space' && !e.target.closest('button,a') && visible) {
      e.preventDefault();
      play(!playing);
    }
    if (e.key === 'Escape') {
      if (document.body.classList.contains('large')) expand();
      else if (mobile.matches) back();
      else toggleFilters(false);
    }
  });
  $('browse').onclick = () => {
    back();
    $('query').focus();
  };
  for (const b of all('[data-open]')) b.onclick = () => showDialog(b.dataset.open);
  for (const b of all('[data-reset]')) b.onclick = reset;
  for (const b of all('[data-back]')) b.onclick = back;
  $('close').onclick = () => $('dialog').close();
  $('dialog').onclick = (ev) => {
    const copyBtn = ev.target.closest('[data-copy]');
    if (copyBtn) return copy(copyBtn.previousElementSibling.textContent, copyBtn);
    if (ev.target.closest('[data-compatible]')) {
      $('dialog').close();
      reset();
      $('rig').value = form.rig = selected.rig;
      toggleFilters(true);
      refresh();
      back();
    }
    if (ev.target === $('dialog')) {
      const b = $('dialog').getBoundingClientRect();
      if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom)
        $('dialog').close();
    }
  };
  new ResizeObserver(resize).observe($('scene'));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    previous = 0;
    if (mode === 'video' && ready) play(playing);
    if (visible) resize();
  }).observe($('viewer'));
  window.onpopstate = () => {
    const id = new URL(location.href).searchParams.get('clip');
    if (id)
      select(
        index.items.find((e) => e.id === id),
        { historyMode: null, scroll: true },
      );
    else back();
  };
}
async function start() {
  const response = await fetch('catalog.json');
  if (!response.ok) throw Error('Missing catalog');
  index = await response.json();
  bind();
  translate();
  play(playing);
  const target = index.items.find((e) => e.id === url.searchParams.get('clip'));
  $('query').value = url.searchParams.get('q') ?? '';
  refresh();
  select(target || results[0] || index.items[0], {
    mobileView: !!target,
    scroll: false,
    historyMode: null,
  });
  requestAnimationFrame(animate);
}
start().catch((err) => {
  $('error').hidden = false;
  $('error').textContent = t('offline');
  console.error(err.message);
});
