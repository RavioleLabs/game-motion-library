---
name: raviole-motion
description: Find game character or animal animations by action, rig, duration or license, compare clips, preview a take and download a verified motion-only or animated GLB. Use for game animation sourcing, looping candidates and retargeting references.
---

# Raviole Motion

Use the local Motion MCP tools when present. Otherwise use the tagged CLI below. No account is needed. Match the user's language.

1. Establish the action, target rig if known, desired format and any licensing limit. Use `motion_facets` for available rig IDs and filters. Search with `motion_search` using e.g. `{"q":"galoper","lang":"fr","limit":4}`. Use a short action word. For an empty result try the broader category or the English verb. Retain hard constraints.
2. Get `motion_get` for the strongest matches. Use `motion_compare` with `left` and `right` IDs to check rig fingerprints, timing and props. Endpoint tests measure local pose distance. Review speed continuity, foot contact and root travel in playback before calling a clip seamless.
3. Return up to three concrete options unless the request calls for more. Include ID, duration in seconds, skeleton, endpoint result and the `view` link. Mention when the requested rig needs retargeting.
4. Call `motion_asset` with the selected `id` and `format`. Use `motion` for bare nodes and tracks, `model` for a skinned character, `poster` or `preview` for a visual reference, `hd` only when available. Preserve the returned per-file license, credit and link. A CC0 track can have a CC BY model and preview. The catalog rig describes the source track. Check previewRig before using the animated model, which may have been retargeted. Include modifications when reusing attributed assets.
5. On a download request use the CLI with an existing destination directory. It verifies length and SHA-256 and refuses overwrites. Read back the result. Avoid unpacking an entire library for one action.

## CLI fallback

Requires Node.js 22+, npm and Git. Substitute only literal argument values, keeping each search term or path a single argument.

```sh
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp search "galoper" --lang fr --limit 4 --json
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp search running --matching --license CC0-1.0 --max 2 --json
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp compare studio-forge studio-walk
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp asset studio-forge --format model
npx --yes --package=https://github.com/RavioleLabs/game-motion-library/releases/download/v2.0.0/raviolelabs-game-motion-library-2.0.0.tgz motion-mcp download studio-forge --format model --out .
```

Read-only alternative: [catalog](https://raviolelabs.github.io/game-motion-library/catalog.json) and [single-record example](https://raviolelabs.github.io/game-motion-library/data/studio-forge.json). [Rights and credit guide](https://github.com/RavioleLabs/game-motion-library/blob/main/ASSETS.md).
