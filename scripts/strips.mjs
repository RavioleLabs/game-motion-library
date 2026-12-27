import { readFile, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const execute = promisify(execFile);
const { items } = JSON.parse(await readFile('docs/catalog.json', 'utf8'));
await mkdir('docs/strips', { recursive: true });
const size = 120,
  raw = { width: size, height: size, channels: 3 },
  span = size ** 2 * 3;
async function strip(item) {
  const { stdout } = await execute(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-threads',
      '1',
      '-i',
      'docs/' + item.files.preview.path,
      '-vf',
      `scale=${size}:${size}:flags=lanczos`,
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      '-',
    ],
    { encoding: 'buffer', maxBuffer: 24 * 1024 * 1024 },
  );
  const n = stdout.length / span;
  if (n !== item.files.preview.frames) throw Error('Missing frames in ' + item.id);
  const frames = Array.from({ length: 10 }, (_, i) => {
    const start = Math.floor((n * (i + 0.5)) / 10) * span;
    return { input: stdout.subarray(start, start + span), raw, left: i * size, top: 0 };
  });
  await sharp({ create: { ...raw, width: 10 * size, background: '#eef1f9' } })
    .composite(frames)
    .webp({ quality: 82 })
    .toFile('docs/strips/' + item.id + '.webp');
}
for (let i = 0; i < items.length; i += 4) await Promise.all(items.slice(i, i + 4).map(strip));
console.log('Contact strips generated for', items.length, 'clips.');
