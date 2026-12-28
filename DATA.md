# Catalog format · 2.0

`catalog.json` includes `version`, `base`, `languages`, `licenses`, `tolerances` and an array of `items`. File paths are relative to the base URL or the local `docs/` folder. Every `data/<id>.json` additionally includes fully qualified URLs, a credit for the demo and license links. The CSV is UTF-8 with one row per clip.

| Field | Meaning |
| --- | --- |
| `id` | Stable ASCII identifier and GLB action name |
| `label` | Localized names in English, French, Spanish, German, Italian, Portuguese, Dutch, Polish, Russian, Turkish, Japanese, Korean and simplified Chinese |
| `category`, `collection` | Browsing group and pack key |
| `author`, `sourceTitle`, `sourceUrl`, `sourceClip` | Movement attribution and original take label |
| `license` | Terms for the motion alone. Read `files[format].license` for the chosen asset |
| `rig`, `rigHash` | Rig family and 16-hex-character signature over sorted joint names, parent names and local rest transforms rounded to seven decimals. Auxiliary prop nodes and empty mesh mounts are omitted. |
| `species`, `props` | Original animal species or null, and names of accessories on the demonstration suit |
| `joints` | Joint count of the source rig at extraction, including accessory nodes |
| `duration`, `channels`, `moving`, `keys` | Seconds, channel count, nonconstant channels and total sampled keys |
| `endpoints` | `match`, count of `failing` tracks, maximum per-track rotation angle (degrees), translation and scale differences in local units |
| `maxRotationStepDegrees` | Largest adjacent quaternion angle. A large value can be intentional for fast strikes and appearances. |
| `fingerprint` | SHA-256 signature of sorted targets, interpolation, sample times and values, computed from source animation tracks |
| `previewRig`, `modelSource` | Skeleton family used in the animated example and URL of the CC0 character source |
| `display` | Precomputed center, viewport height in model units, floor and camera pitch for the example |
| `angle` | Initial preview yaw in radians |
| `files` | `motion`, `model`, `poster`, `preview`, optional `hd`. Includes path, bytes, SHA-256, license and applicable dimensions, frame count and rate. |

All GLBs use glTF 2.0 with one animation, Y up. Import at the original scale. Motion-only GLBs contain a node hierarchy and local translation, quaternion rotation and scale channels. A matching base rig is a starting point for binding channels by name. Check auxiliary prop channels, root paths and importer sanitization. Different signatures generally require retargeting. The model is a separate preview. 23 humanoid clips were retargeted to the demo mannequin. Their channel counts, names and timing samples can differ from those of the source. Filenames are deterministic. For reproducible builds, pin the release tag and verify each downloaded file against its SHA-256.

The endpoint test allows a shortest quaternion difference of 1°, position difference of 0.001 and scale difference of 0.001 in local track units. It is intentionally strict for root motion. Equal endpoints alone do not ensure smooth speed, stationary feet, or a desirable loop. Video time is rounded to a whole number of frames. GLB timing is authoritative.

## File revisions

Use each record's `files[format].path` or absolute `url`. Paths can include a revision directory. Version 2 replaced the demonstration assets and preview videos. Version 3 keeps 262 clips and updates the animated models, posters and videos of six dance and strike clips. Use the catalog and files from the same release. The legacy entries in `compatibility.json` cover only the earlier 1.1 path migrations.
