# Raviole Motion

[**Explore the 3D library**](https://raviolelabs.github.io/game-motion-library/) · [MCP setup](#mcp) · [Catalog JSON](docs/catalog.json) · [CSV](docs/catalog.csv) · [Rights and credits](ASSETS.md) · [Français](FR.md)

Find a game animation by action, duration, skeleton or license. Watch it on a character, inspect the joints, then take the source animation or download the skinned example. You can also search from your editor with the included MCP server.

| [Forge](https://raviolelabs.github.io/game-motion-library/?clip=studio-forge) | [Dance](https://raviolelabs.github.io/game-motion-library/?clip=ual-dance-loop) | [Jump kick](https://raviolelabs.github.io/game-motion-library/?clip=strike-jump-kick) | [Gallop](https://raviolelabs.github.io/game-motion-library/?clip=wild-horse-gallop) |
| --- | --- | --- | --- |
| ![Forge](docs/posters/studio-forge.webp) | ![Dance](docs/posters/ual-dance-loop.webp) | ![Jump kick](docs/posters/strike-jump-kick.webp) | ![Gallop](docs/posters/wild-horse-gallop.webp) |

- **533 clips** including alternate takes. Search their names in 13 languages. The interface is available in English and French.
- **179 RavioleLabs clips** under CC BY 4.0, **239 Quaternius clips** and **115 Kay Lousberg clips** from CC0 collections.
- **533 silent previews** at 600 × 600, ten-frame strips and **24 HD examples** at 1080 × 1080, 30 fps.
- **318 source clips** whose first and last poses match within the published tolerances. Check speed and foot contact before treating a take as a seamless loop.

## Preview and download

[Open an example](https://raviolelabs.github.io/game-motion-library/?clip=studio-forge). Drag to orbit. Press Space to pause, use the timeline to scrub and toggle the skeleton to inspect the joints. Favorites stay in your browser.

| Download | What you get |
| --- | --- |
| Motion only | A GLB with the original animation tracks and node hierarchy. No character geometry. Use it with a compatible skeleton or retarget it in your editor. |
| Animated character | A GLB with a skinned Quaternius mannequin or animal. The mannequin has a custom finish. Adapted motion and accessory placement can differ from the source. |
| Preview | A short silent MP4. Selected clips also have an HD sample. |
| Metadata | Source, author, license, dimensions, duration, fingerprints and file digests. |

Source rig, joint counts and pose comparisons describe the motion-only file. Check `previewRig` for the character. Some gestures are mimed. Check `props` and inspect the action with your own rig before using it. [Data format](DATA.md).

## MCP

Use Node.js 22+ with npm. Search runs locally from a bundled catalog. No key or account is required. The [small CLI package](https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz) loads assets only when requested.

```sh
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp search "gallop" --limit 3
```

For an MCP client with stdio support, add this entry to your existing configuration.

```json
{
  "mcpServers": {
    "raviole-motion": {
      "command": "npx",
      "args": [
        "--yes",
        "--package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz",
        "motion-mcp"
      ]
    }
  }
}
```

> Find three CC0 running clips shorter than two seconds. Compare the source rigs and give me a preview link and credit for each. Wait before downloading.

The server provides `motion_facets`, `motion_search`, `motion_get`, `motion_compare` and `motion_asset`. It also exposes a clip viewer for clients that support MCP Apps. [Guide for assistants](skills/raviole-motion/SKILL.md).

With a local checkout, run `npm ci` first. These commands do not start a server.

```sh
node bin/cli.mjs search "forger" --lang fr --limit 3
node bin/cli.mjs compare studio-forge studio-walk
node bin/cli.mjs asset studio-forge --format model
node bin/cli.mjs download studio-forge --format motion --out .
```

Downloads verify the expected byte length and SHA-256 digest and refuse to replace an existing file. Downloading and opening remote previews requires internet access.

## From code

```js
const base = 'https://raviolelabs.github.io/game-motion-library/'
const {items} = await fetch(base + 'catalog.json').then(r => r.json())
for (const item of items) {
  if (item.category === 'locomotion' && item.license === 'CC0-1.0' && item.duration < 2)
    console.log(item.label.en, base + item.files.motion.path)
}
```

[Complete record](https://raviolelabs.github.io/game-motion-library/data/studio-forge.json) with absolute URLs and a ready-to-copy credit.

## Collections

| Collection | Clips | Content |
| --- | ---: | --- |
| Studio | 42 | Work, domestic routines and animated accessories |
| Craft | 41 | Real-time performances baked onto a compact rig |
| Stage | 41 | Alternate takes on the same compact rig |
| Flight | 17 | Takeoffs, landings and aerial moves |
| Mini | 8 | Waves, jumps and rolls |
| Dance | 10 | Full-body gestures and dance |
| Strike | 20 | Kicks, punches, swings and throws |
| Universal Animation Library 1 and 2 | 81 | Quaternius humanoid actions |
| KayKit Character Animations | 115 | Kay Lousberg’s movement, tools, simulation and combat actions |
| Wild | 158 | Quaternius animals across 17 species |

## Build and test

The full checkout contains the media library. The web app is static. Its viewer uses WebGL with a video fallback. The build reads the committed catalog and media, generates CSV and per-clip JSON, bundles the site and builds the MCP panel.

```sh
npm ci
npm run build
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

`npm run strips` rebuilds the preview strips with FFmpeg and Sharp. Use `CHECK_LIVE=1 npm test` for the optional download test after deployment. Tests cover GLB validation, absence of mesh data in the motion-only files, digests, search, licensing and two MCP transports.

**Licenses** · [MIT](LICENSE) for code, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for original motion and catalog contributions, CC0 for the original third-party material. [Per-file credits](ASSETS.md) · [Panel notices](NOTICES.txt) · [Viewer and fonts](docs/NOTICES.txt).
