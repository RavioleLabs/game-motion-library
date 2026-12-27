import { readFileSync } from 'node:fs';
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';
import { index, find, facets, detail, asset, compareMotions, download, languages } from './catalog.mjs';
import { categories, formats } from './query.mjs';

const ui = 'ui://raviole-motion/catalog-v1.html';
const panel = readFileSync(new URL('./panel.html', import.meta.url), 'utf8');
const db = facets();
const id = z
  .string()
  .regex(/^[a-z0-9-]{2,100}$/)
  .describe('Exact ID from motion_search, for example studio-forge.');
const lang = z
  .enum(languages)
  .optional()
  .describe('Result title language. Search always includes all 13 languages.');
const response = (value) => ({
  content: [{ type: 'text', text: JSON.stringify(value) }],
  structuredContent: value,
});
const error = (err) => ({ isError: true, content: [{ type: 'text', text: err.message }] });
const inputSearch = z
  .object({
    q: z
      .string()
      .max(160)
      .optional()
      .describe('Action, animal, prop or ID. For example forge, cheval, caminar or 跳跃.'),
    lang,
    category: z.enum(categories).optional(),
    collection: z.enum(Object.keys(db.collection)).optional(),
    author: z.enum(Object.keys(db.author)).optional(),
    rig: z.enum(Object.keys(db.rig)).optional(),
    rigHash: z
      .string()
      .regex(/^[0-9a-f]{16}$/)
      .optional(),
    license: z
      .enum(Object.keys(db.license))
      .optional()
      .describe('License of the motion tracks alone. Demo assets are CC BY 4.0.'),
    minSeconds: z.number().min(0).optional(),
    maxSeconds: z.number().min(0).optional(),
    matchingEndpoints: z
      .boolean()
      .optional()
      .describe('Match local start/end positions, rotations and scales. Does not check velocity.'),
    hd: z.boolean().optional(),
    withProps: z.boolean().optional(),
    sort: z.enum(['relevance', 'duration', 'longest', 'name']).optional(),
    limit: z.number().int().min(1).max(30).optional(),
    offset: z.number().int().min(0).max(100000).optional(),
  })
  .strict();
export function makeServer() {
  const server = new McpServer(
    { name: 'raviole-motion', version: index.version },
    {
      instructions:
        'Use motion_search, then motion_get or motion_asset for exact URLs. Always distinguish CC0 motion from the CC BY character. Report the author, credit and file type.',
    },
  );
  const add = (name, title, description, inputSchema, fn, view = false) => {
    const config = {
      title,
      description,
      inputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    };
    const run = async (params) => {
      try {
        return response(fn(params));
      } catch (e) {
        return error(e);
      }
    };
    if (view) registerAppTool(server, name, { ...config, _meta: { ui: { resourceUri: ui } } }, run);
    else server.registerTool(name, config, run);
  };
  add(
    'motion_facets',
    'Explore the catalog',
    'Counts, languages, authors, categories, licenses and available rig families. Uses local metadata.',
    z.object({}).strict(),
    () => db,
  );
  add(
    'motion_search',
    'Search game motions',
    'Find actions, characters and props in the versioned catalog. Results are paginated. Returns titles and preview links.',
    inputSearch,
    find,
    true,
  );
  add(
    'motion_get',
    'Inspect one motion',
    'Inspect source, retargeting hints, endpoint errors and every download with SHA-256 and credits.',
    z.object({ id, lang }).strict(),
    (a) => detail(a.id, a.lang),
    true,
  );
  add(
    'motion_compare',
    'Compare two motions',
    'Check base rig compatibility, props, durations, track equality and endpoint gaps.',
    z.object({ left: id, right: id, lang }).strict(),
    (a) => compareMotions(a.left, a.right, a.lang),
    true,
  );
  add(
    'motion_asset',
    'Get a file link',
    'Get a download URL, byte count, SHA-256 and attribution. Motion contains nodes and tracks. Model includes the character. No file is written.',
    z.object({ id, format: z.enum(formats) }).strict(),
    (a) => asset(a.id, a.format),
  );
  const json = (url, data) => ({
    contents: [{ uri: url.href, mimeType: 'application/json', text: JSON.stringify(data) }],
  });
  server.registerResource(
    'catalog',
    'motion://library/catalog',
    { mimeType: 'application/json', description: 'Available filters and credits' },
    (u) => json(u, db),
  );
  server.registerResource(
    'motion',
    new ResourceTemplate('motion://library/clip/{id}', { list: undefined }),
    { description: 'Clip metadata for an exact ID', mimeType: 'application/json' },
    (u, { id }) => json(u, detail(id)),
  );
  server.registerResource(
    'media',
    new ResourceTemplate('motion://library/file/{id}/{format}', { list: undefined }),
    { description: 'Fetch and verify one motion, model, poster, preview or HD sample.' },
    async (u, { id, format }) => {
      const { info, data } = await download(id, format);
      const mimeType = { webp: 'image/webp', glb: 'model/gltf-binary', mp4: 'video/mp4' }[
        info.path.split('.').at(-1)
      ];
      return { contents: [{ uri: u.href, mimeType, blob: data.toString('base64') }] };
    },
  );
  const meta = {
    ui: {
      csp: { resourceDomains: [new URL(index.base).origin], connectDomains: [] },
      prefersBorder: true,
    },
  };
  registerAppResource(
    server,
    'Motion gallery',
    ui,
    { description: 'Interactive preview cards', _meta: meta },
    async () => ({
      contents: [{ uri: ui, mimeType: RESOURCE_MIME_TYPE, text: panel, _meta: meta }],
    }),
  );
  server.registerPrompt(
    'select_motion',
    {
      description: 'Choose compatible clips with provenance and a usage note.',
      argsSchema: { movement: z.string().min(1).max(160), rig: z.string().max(60).optional() },
    },
    ({ movement, rig }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Find up to three motions for ${movement}${rig ? ' on ' + rig : ''}. Compare rig signatures and endpoint gaps, then give me the correct motion-only links, licenses and demo links.`,
          },
        },
      ],
    }),
  );
  return server;
}
