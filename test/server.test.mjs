import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { makeServer } from '../src/server.mjs';
import { localHttp } from '../src/transport.mjs';
import { find, facets, compareMotions, detail, asset, save, verify, download } from '../src/catalog.mjs';

test('13 languages, stable paging, rights and endpoint filters', () => {
  const db = facets();
  assert.equal(db.languages.length, 13);
  assert.equal(db.total, 533);
  assert.equal(db.hd, 24);
  const a = find({ q: 'cheval', lang: 'fr', limit: 1 });
  assert.equal(a.items[0].id, 'wild-horse-gallop');
  assert.equal(a.next, 1);
  assert.notEqual(find({ q: 'cheval', lang: 'fr', offset: a.next }).items[0].id, a.items[0].id);
  assert.equal(find({ q: 'unknownxxyy' }).total, 0);
  assert.equal(find({ matchingEndpoints: true }).total, 318);
  assert.equal(find({ license: 'CC0-1.0' }).total, 354);
  assert.equal(find({ lang: 'ja', q: '鍛冶' }).items[0].title, '鍛冶');
  assert.equal(find({ hd: true }).total, 24);
  assert.throws(() => find({ limit: -1 }));
  assert.throws(() => find({ maxSeconds: 1, minSeconds: 3 }));
  assert.throws(() => asset('studio-forge', '__proto__'));
  assert.throws(() => asset('../demo', 'motion'));
  assert.throws(() => asset('studio-idle', 'hd'));
});
test('metadata and comparison distinguish demo and motion licenses', () => {
  const d = detail('kay-cheering');
  assert.equal(d.files.motion.license, 'CC0-1.0');
  assert.equal(d.files.model.license, 'CC-BY-4.0');
  assert.ok(d.files.model.credit.includes('RavioleLabs'));
  assert.ok(!d.files.motion.credit.includes('Demo character'));
  assert.ok(compareMotions('studio-forge', 'studio-sleep').sameBaseRig);
  assert.ok(!compareMotions('studio-forge', 'mini-wave').sameBaseRig);
});
test('corrupt and oversized data fail before any file is created', async () => {
  const fetchFn = async () => new Response(new Uint8Array(4));
  const folder = await mkdtemp(join(tmpdir(), 'motion-'));
  try {
    await assert.rejects(save('studio-forge', 'motion', folder, fetchFn), /integrity/);
    await assert.rejects(
      download('studio-forge', 'poster', async () => new Response(new Uint8Array(1000000))),
      /size/,
    );
    await assert.rejects(
      download('studio-forge', 'poster', async () => new Response(null, { status: 404 })),
      /404/,
    );
    await assert.rejects(readFile(join(folder, 'studio-forge-motion.glb')), { code: 'ENOENT' });
  } finally {
    await rm(folder, { recursive: true });
  }
});
test('CLI emits valid JSON for agent pipelines', () => {
  const call = (...args) =>
    JSON.parse(execFileSync(process.execPath, ['bin/cli.mjs', ...args], { encoding: 'utf8' }));
  assert.equal(
    call('search', 'cheval', '--limit', '1', '--lang', 'fr', '--json').items[0].title,
    'Cheval · Galoper',
  );
  assert.equal(call('asset', 'studio-forge', '--format', 'hd').width, 1080);
  assert.equal(call('compare', 'studio-forge', 'studio-forge').sameTracks, true);
  assert.equal(call('get', 'studio-forge').id, 'studio-forge');
});
async function exercise(transport) {
  const client = new Client({ name: 'gallery-tests', version: '1.0.0' });
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.equal(tools.length, 5);
    assert.ok(tools.every((tool) => tool.annotations.readOnlyHint));
    const ui = tools.find((t) => t.name === 'motion_search')._meta.ui.resourceUri;
    assert.match(ui, /^ui:/);
    const run = (name, args = {}) => client.callTool({ name, arguments: args });
    const search = await run('motion_search', { q: 'forge', lang: 'fr' });
    assert.equal(search.isError, undefined, JSON.stringify(search.content).slice(0, 200));
    assert.equal(search.structuredContent.items[0].id, 'studio-forge');
    assert.equal((await run('motion_facets')).structuredContent.total, 533);
    assert.equal((await run('motion_get', { id: 'bad-id' })).isError, true);
    assert.equal((await run('motion_search', { limit: 300 })).isError, true);
    assert.equal(
      (await run('motion_asset', { id: 'kay-cheering', format: 'motion' })).structuredContent.license,
      'CC0-1.0',
    );
    assert.equal(
      (await run('motion_compare', { left: 'studio-forge', right: 'studio-run' })).structuredContent
        .sameBaseRig,
      true,
    );
    const html = (await client.readResource({ uri: ui })).contents[0];
    assert.equal(html.mimeType, 'text/html;profile=mcp-app');
    assert.ok(html.text.includes('Raviole Motion') && !html.text.includes('/*PANEL*/'));
    const metadata = await client.readResource({ uri: 'motion://library/clip/mini-wave' });
    assert.equal(JSON.parse(metadata.contents[0].text).id, 'mini-wave');
    const prompt = await client.getPrompt({ name: 'select_motion', arguments: { movement: 'run' } });
    assert.ok(prompt.messages.length);
    if (process.env.CHECK_LIVE === '1') {
      const result = await client.readResource({ uri: 'motion://library/file/mini-wave/motion' });
      verify(Buffer.from(result.contents[0].blob, 'base64'), asset('mini-wave', 'motion'));
    }
  } finally {
    await client.close();
  }
}
test('real MCP client over stdio', () =>
  exercise(new StdioClientTransport({ command: process.execPath, args: ['bin/cli.mjs'] })));
test('real MCP client over local Streamable HTTP and origin checks', async () => {
  const endpoint = await localHttp(makeServer);
  try {
    assert.equal(
      (await fetch(endpoint.url, { method: 'POST', headers: { origin: 'https://example.org' } })).status,
      403,
    );
    assert.equal((await fetch(endpoint.url)).status, 405);
    assert.equal((await fetch(endpoint.url + '/other')).status, 404);
    assert.equal(
      (
        await fetch(endpoint.url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{',
        })
      ).status,
      400,
    );
    await exercise(new StreamableHTTPClientTransport(new URL(endpoint.url)));
  } finally {
    await endpoint.close();
  }
});
test('download, verify and refuse overwrite', { skip: process.env.CHECK_LIVE !== '1' }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'motion-live-'));
  try {
    const result = await save('studio-forge', 'model', dir);
    verify(await readFile(result.file), result);
    await assert.rejects(save('studio-forge', 'model', dir), { code: 'EEXIST' });
  } finally {
    await rm(dir, { recursive: true });
  }
});
