#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { asset, compareMotions, detail, facets, find, save } from '../src/catalog.mjs';
const help = `Raviole Motion · Node.js 22+
  motion-mcp                         Run the stdio MCP server
  motion-mcp http [--port 7313]      Local Streamable HTTP at /mcp
  motion-mcp facets
  motion-mcp search [terms] [--lang fr] [--license CC0-1.0] [--limit 6]
      [--offset N] [--category combat] [--rig universal-65] [--collection flight]
      [--min N] [--max N] [--matching] [--hd] [--props] [--sort duration]
  motion-mcp get ID [--lang fr]
  motion-mcp compare ID ID
  motion-mcp asset ID [--format motion|model|poster|preview|hd]
  motion-mcp download ID [--format motion] [--out EXISTING_DIRECTORY]
Use --json for machine-readable search results. All other data commands emit JSON.`;
async function main() {
  const {
    values: v,
    positionals: [cmd = 'stdio', ...args],
  } = parseArgs({
    allowPositionals: true,
    options: Object.fromEntries([
      ...[
        'port',
        'lang',
        'rig',
        'license',
        'collection',
        'category',
        'min',
        'max',
        'limit',
        'offset',
        'format',
        'out',
        'sort',
        'author',
      ].map((k) => [k, { type: 'string' }]),
      ...['matching', 'hd', 'props', 'json', 'help'].map((k) => [k, { type: 'boolean' }]),
    ]),
  });
  if (cmd === 'help' || v.help) return console.log(help);
  if (cmd === 'stdio' || cmd === 'http') {
    if (args.length || Object.keys(v).some((k) => k !== 'port' || cmd !== 'http'))
      throw Error('Use --help for server options.');
    const { makeServer } = await import('../src/server.mjs');
    const { serve, stdio } = await import('../src/transport.mjs');
    return cmd === 'http' ? serve(makeServer, Number(v.port ?? 7313)) : stdio(makeServer);
  }
  const count = { facets: 0, get: 1, compare: 2, asset: 1, download: 1 };
  if (cmd !== 'search' && (!Object.hasOwn(count, cmd) || args.length !== count[cmd])) throw Error(help);
  const data = facets();
  if (v.lang && !data.languages.includes(v.lang)) throw Error('Unknown language.');
  const [id, right] = args;
  const format = v.format ?? 'motion';
  const print = (x) => console.log(JSON.stringify(x, null, 2));
  if (cmd === 'facets') return print(data);
  if (cmd === 'get') return print(detail(id, v.lang));
  if (cmd === 'compare') return print(compareMotions(id, right, v.lang));
  if (cmd === 'asset') return print(asset(id, format));
  if (cmd === 'download') return print(await save(id, format, v.out ?? '.'));
  for (const key of ['category', 'license', 'rig', 'collection', 'author'])
    if (v[key] && !Object.hasOwn(data[key], v[key])) throw Error('Unknown ' + key + '. See facets.');
  const number = (k) => {
    if (v[k] == null) return;
    const n = Number(v[k]);
    if (!Number.isFinite(n) || n < 0) throw Error('Invalid --' + k);
    return n;
  };
  const result = find({
    ...v,
    q: args.join(' '),
    minSeconds: number('min'),
    maxSeconds: number('max'),
    limit: number('limit'),
    offset: number('offset'),
    matchingEndpoints: v.matching,
    withProps: v.props,
  });
  if (v.json) return print(result);
  console.log(result.total + ' matches');
  for (const e of result.items)
    console.log(
      `${e.id}   ${e.title} · ${e.duration.toFixed(2)}s · ${e.rig} · ${e.motionLicense}\n  ${e.view}`,
    );
  if (result.next != null) console.log('More results with --offset ' + result.next);
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
