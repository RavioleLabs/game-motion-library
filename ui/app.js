import { App } from '@modelcontextprotocol/ext-apps';
const app = new App({ name: 'Raviole Motion', version: '2.0.0' });
const target = document.querySelector('main'),
  note = document.querySelector('#note');
const domain = 'https://raviolelabs.github.io/game-motion-library/';
function element(tag, value, cls) {
  const el = document.createElement(tag);
  if (value !== undefined) el.textContent = value;
  if (cls) el.className = cls;
  return el;
}
function show(data) {
  const rows = data.items ?? (data.left ? [data.left, data.right] : [data]);
  const results = rows.filter((x) => x.id && /^[a-z0-9-]+$/.test(x.id)).slice(0, 30);
  target.replaceChildren();
  note.textContent =
    data.sameBaseRig != null
      ? data.sameBaseRig
        ? 'Same base rig'
        : 'Retargeting required'
      : (data.total ?? results.length) + ' motions';
  for (const entry of results) {
    const btn = element('button');
    const im = element('img');
    im.alt = '';
    im.src = domain + 'posters/' + entry.id + '.webp';
    const box = element('div');
    box.append(
      element('strong', entry.title),
      element('small', entry.rig + ' · ' + entry.duration.toFixed(2) + 's'),
      element('small', entry.motionLicense + ' · ' + entry.author),
    );
    btn.append(im, box);
    btn.onclick = async () => {
      const url = domain + '?clip=' + entry.id;
      try {
        const res = await app.openLink({ url });
        if (res?.isError) throw Error();
      } catch {
        note.textContent = url;
      }
    };
    target.append(btn);
  }
  if (!results.length) target.textContent = 'Try a shorter query or a different rig.';
  if (data.files?.preview) {
    const vid = element('video');
    vid.src = domain + 'previews/' + data.id + '.mp4';
    vid.controls = true;
    vid.loop = true;
    vid.muted = true;
    vid.playsInline = true;
    target.prepend(vid);
  }
}
app.ontoolresult = (result) => {
  if (result.structuredContent) show(result.structuredContent);
  else note.textContent = 'No matches';
};
app.connect().catch(() => {
  note.textContent = 'Open this view inside an MCP Apps host.';
});
