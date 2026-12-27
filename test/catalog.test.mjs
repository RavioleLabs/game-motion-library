import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as read, readdirSync as ls } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { validateBytes } from 'gltf-validator';
import { categories, credit, facet, search, compare } from '../src/query.mjs';
import { languagesCheck, csv } from '../scripts/catalog.mjs';
const index = JSON.parse(read('docs/catalog.json', 'utf8')),
  a = index.items;
const get = (id) => a.find((e) => e.id === id);
const sha = (b) => createHash('sha256').update(b).digest('hex');

test('all catalog entries have 13 titles, per-clip endpoints, distinct track data and licenses', () => {
  languagesCheck(index);
  assert.equal(a.length, 533);
  assert.equal(index.languages.length, 13);
  assert.equal(new Set(a.map((e) => e.fingerprint)).size, a.length);
  assert.deepEqual(facet(a, 'license'), { 'CC0-1.0': 354, 'CC-BY-4.0': 179 });
  assert.equal(a.filter((e) => e.files.hd).length, 24);
  assert.equal(a.filter((e) => e.endpoints.match).length, 318);
  assert.deepEqual(Object.keys(facet(a, 'category')).sort(), [...categories].sort());
  assert.equal(csv(index), read('docs/catalog.csv', 'utf8'));
  for (const e of a) {
    const detail = JSON.parse(read('docs/data/' + e.id + '.json', 'utf8'));
    assert.equal(detail.id, e.id);
    assert.equal(detail.credit, credit(index, e));
    assert.equal(detail.files.motion.url, index.base + e.files.motion.path);
    assert.equal(e.files.motion.license, e.license);
    assert.equal(e.files.model.license, 'CC-BY-4.0');
    assert.equal(e.endpoints.match, e.endpoints.failing === 0);
    assert.ok(e.duration > 0 && e.moving > 0 && e.moving <= e.channels);
    assert.ok(e.author === 'RavioleLabs' ? e.license === 'CC-BY-4.0' : e.license === 'CC0-1.0');
    assert.match(e.sourceUrl, /^https:\/\//);
  }
});

test('media paths, byte counts and digests cover every published asset', () => {
  const seen = new Set();
  for (const e of a) {
    for (const [kind, f] of Object.entries(e.files)) {
      assert.equal(
        f.path.replace(/^r2\//, ''),
        { motion: 'clips/', model: 'models/', poster: 'posters/', preview: 'previews/', hd: 'samples/' }[
          kind
        ] +
          e.id +
          { motion: '.glb', model: '.glb', poster: '.webp', preview: '.mp4', hd: '.mp4' }[kind],
      );
      const b = read(join('docs', f.path));
      assert.equal(b.length, f.bytes, f.path);
      assert.equal(sha(b), f.sha256, f.path);
      assert.ok(!seen.has(f.path));
      if (f.frames) {
        assert.ok(Math.abs(f.frames - f.fps * e.duration) <= 1);
        assert.equal(b.toString('ascii', 4, 8), 'ftyp');
      }
      seen.add(f.path);
    }
    for (const dir of ['strips'])
      assert.equal(read(`docs/${dir}/${e.id}.webp`).toString('ascii', 8, 12), 'WEBP');
  }
  const legacy = JSON.parse(read('docs/compatibility.json', 'utf8')).retainedFiles;
  assert.ok(legacy.length > 0);
  for (const entry of legacy) {
    const b = read('docs/' + entry.path);
    assert.equal(b.length, entry.bytes);
    assert.equal(sha(b), entry.sha256);
    assert.ok(seen.has('r2/' + entry.path));
    assert.ok(!seen.has(entry.path));
    seen.add(entry.path);
  }
  for (const folder of ['models', 'clips', 'posters', 'previews', 'samples', 'r2']) {
    for (const entry of ls('docs/' + folder, { recursive: true, withFileTypes: true })) {
      if (entry.isDirectory()) continue;
      const path = join(entry.parentPath, entry.name)
        .replaceAll('\\', '/')
        .replace(/^docs\//, '');
      assert.ok(seen.has(path), 'Unlisted ' + path);
    }
  }
  for (const folder of ['data', 'strips']) assert.equal(ls('docs/' + folder).length, a.length);
});
test('all GLBs pass Khronos validation and each stripped clip is free of geometry', async () => {
  for (const item of a) {
    let base;
    for (const kind of ['motion', 'model']) {
      const file = item.files[kind],
        b = read('docs/' + file.path);
      const result = await validateBytes(new Uint8Array(b), { maxIssues: 80 });
      assert.equal(result.issues.numErrors, 0, file.path);
      const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
      assert.equal(j.animations.length, 1);
      assert.equal(j.animations[0].name, item.id);
      assert.ok(j.animations[0].channels.length > 0);
      if (kind === 'motion') assert.equal(j.animations[0].channels.length, item.channels);
      assert.ok(!j.images && !j.textures && j.buffers.length === 1 && !j.buffers[0].uri);
      if (kind === 'motion') {
        assert.ok(!j.meshes && !j.materials && !j.skins);
        const allowed = new Set(
          j.animations.flatMap((a) => a.samplers.flatMap((s) => [s.input, s.output])),
        );
        assert.equal(j.accessors.length, allowed.size);
        for (const node of j.nodes) assert.ok(!('mesh' in node || 'skin' in node || 'extras' in node));
        base = j;
      } else {
        assert.ok(j.meshes.length >= 1);
        assert.ok(j.skins[0].joints.length > 0);
        assert.match(j.asset.copyright, /Quaternius/);
        assert.ok(item.display.height > 0 && item.display.center.every(Number.isFinite));
        const first = j.animations[0];
        const duration = Math.max(...first.samplers.map((s) => j.accessors[s.input].max[0]));
        assert.ok(Math.abs(duration - item.duration) < 1e-4, item.id);
        for (const channel of first.channels) assert.ok(j.nodes[channel.target.node]);
        if (item.rig === item.previewRig) {
          // Accessor order can differ after the skin is packed. Check the actual channel samples.
          const motion = read('docs/' + item.files.motion.path);
          const samples = (bytes, doc, i) => {
            const a = doc.accessors[i],
              view = doc.bufferViews[a.bufferView];
            const start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0) + (a.byteOffset || 0);
            return bytes.subarray(start, start + 4 * a.count * { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]);
          };
          assert.deepEqual(first.channels, base.animations[0].channels);
          for (const [i, s] of first.samplers.entries())
            for (const key of ['input', 'output']) {
              assert.ok(
                samples(b, j, s[key]).equals(samples(motion, base, base.animations[0].samplers[i][key])),
                item.id,
              );
            }
        } else {
          assert.equal(item.previewRig, 'universal-65');
          assert.ok(j.nodes.some((n) => n.name === 'pelvis'));
          assert.ok(j.nodes.some((n) => n.name === 'hand_l'));
        }
      }
    }
  }
});
test('search combines multilingual names, approximate terms, rig, duration and rights', () => {
  for (const term of ['smithing', 'forgeron', '鍛冶', 'forge', 'forjar', '锻造', 'studio-forge'])
    assert.ok(
      search(a, { q: term }).some((e) => e.id === 'studio-forge'),
      term,
    );
  assert.ok(search(a, { q: 'cheval galoper' }).some((e) => e.id === 'wild-horse-gallop'));
  assert.ok(search(a, { q: 'epee' }).some((e) => e.id.includes('sword')));
  const r = search(a, { q: 'course', license: 'CC0-1.0', maxSeconds: 2 });
  assert.ok(r.length >= 3 && r.every((e) => e.duration <= 2 && e.license === 'CC0-1.0'));
  assert.equal(search(a, { hd: true }).length, 24);
  assert.equal(search(a, { hd: false }).length, a.length - 24);
  assert.deepEqual(search(a, { q: 'xqz9903139zz' }), []);
  assert.ok(search(a, { matchingEndpoints: false }).every((e) => !e.endpoints.match));
  assert.ok(search(a, { withProps: true }).every((e) => e.props.length));
  assert.ok(compare(get('studio-forge'), get('studio-walk')).sameBaseRig);
  assert.ok(!compare(get('studio-forge'), get('mini-hop')).sameBaseRig);
  assert.doesNotMatch(credit(index, get('kay-cheering'), 'motion'), /CC BY/);
  assert.match(credit(index, get('kay-cheering'), 'model'), /CC BY/);
});

test('revised animal walks end after one gait cycle and the fall is a one-shot', () => {
  for (const [id, seconds] of [
    ['wild-cow-walk', 5 / 3],
    ['wild-zebra-walk', 4 / 3],
  ]) {
    assert.ok(Math.abs(get(id).duration - seconds) < 1e-5);
    assert.equal(get(id).endpoints.match, true);
  }
  assert.equal(get('studio-flatten').endpoints.match, false);
  assert.ok(get('studio-flatten').moving > 10);
});
