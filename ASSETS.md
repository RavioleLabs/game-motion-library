# Asset licenses and provenance

The [machine-readable catalog](docs/catalog.json) records the source title, original action name, author and individual license of each download. The MIT license at the repository root applies to code, tests, build scripts and the interface.

| Files | Terms |
| --- | --- |
| `docs/clips/{studio,craft,stage,mini,flight,dance,strike}-*.glb` | Original motion by RavioleLabs, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `docs/clips/ual-*.glb` | Quaternius, [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) and [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `docs/clips/wild-*.glb` | Quaternius, [Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `docs/clips/kay-*.glb` | Kay Lousberg, [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `docs/models/`, `docs/posters/`, `docs/previews/`, `docs/strips/`, `docs/samples/` | Original mannequin finishing, adaptation, accessories, stills and renders by RavioleLabs, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The CC0 tracks in these files remain CC0. |
| `docs/catalog.*`, `docs/data/` | Original catalog and translations by RavioleLabs, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Underlying facts and public domain contributions remain freely usable. |
| Local typefaces and third-party libraries | [SIL Open Font License 1.1 and MIT notices](docs/NOTICES.txt) |

The same terms apply under `docs/r2/`. In the 1.1 release, the cow and zebra walks end after one complete moving cycle. Their demo meshes have a continuous tail attachment. The sleeping take has a stronger breathing gesture. The fall starts upright and includes the impact. [Compatibility entries](docs/compatibility.json) identify the files preserved from that revision. Use the version 2 catalog for current downloads.

The two Universal releases contribute 39 and 42 takes respectively. The KayKit selection includes movement, general actions, tools, simulation and combat. The animal releases use selected takes per species. The library separates takes, normalizes rotations, collapses constant tracks and removes unrelated data. The motion-only downloads contain no meshes, textures or skins.

The base mannequin in the new previews is from [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) by Quaternius. The animal models are from [Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html) by Quaternius. Both original model sources are CC0. We changed mesh details, materials, lighting and staging, adapted 294 takes to the mannequin and added original accessories to selected demonstrations. The source models and CC0 motion retain their original terms. CC BY covers only our creative contributions. Please credit the source authors, and do not present their work as your own.

Earlier compatibility assets listed separately in `docs/compatibility.json` use the original geometric demonstration models by RavioleLabs. The current catalog points to the new previews.

For a CC BY motion or demonstration file, preserve the creator, license and source link, and mention your changes. Example for an unmodified file:

> Forge (studio-forge) by RavioleLabs · [Raviole Motion](https://raviolelabs.github.io/game-motion-library/?clip=studio-forge) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

For a demo, copy the full credit in the viewer, including the original character or animation source. For the underlying CC0 motion alone, credit is optional. No endorsement by any source author is implied.

Please open a GitHub issue with the clip ID and a public reference if a credit needs correction. Keep private model files out of public issues.
