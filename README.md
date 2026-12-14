# Skybreak roster mod

This is a local mod for [millZach/skybreak at 74802a4](https://github.com/millZach/skybreak/tree/74802a413039d9435febd24295245cc8122f2539). The reference images repeat, so the roster contains four distinct fighters. The two unpainted figures were interpreted as Naruto and Ichigo. The meshes and portraits are new adaptations of the images, not scans or imported character files.

## Install the overlay

1. Start with a clean copy of the linked revision, preferably on a new branch.
2. Extract `skybreak-roster.zip` into the repository root, beside `assets/`. Allow it to replace the matching files, including `index.html`. **Keep the existing `assets/` directory.** The overlay uses the base game's arena, effects and sounds.
3. Serve the repository with an HTTP server, for example `python3 -m http.server 8000`, and open `http://localhost:8000/` in a WebGL 2 browser. For GitHub Pages, commit the extracted files to the branch being published. No GitHub account is needed to play locally.

Use **Versus** to select both a fighter and a CPU rival. **Arcade** cycles through the other three fighters. **Training** includes free practice and the original guided lessons at `combos.html`. The set of moves and timing for each slot are inherited from Skybreak; effects and move names are themed for the replacement fighter.

## Run or modify this project

The local preview is already prepared. Use Node 20.19+ or 22.12+, run `npm ci`, then `npm run dev`. The React entry is `src/App.tsx`. The app is served from a directory, not a standalone HTML file.

The upstream repository publishes a bundled game, not the original authoring project. `tools/prepare.mjs` checks the bundle hash, applies a version-specific adapter, retargets the motion clips by joint name and rebuilds the mod. It reads the checkout without editing it. Do not hand-edit the generated `public/skybreak.js`, `public/skybreak.css` or `public/worker.js`.

```sh
git clone https://github.com/millZach/skybreak.git ../skybreak-base
git -C ../skybreak-base checkout 74802a413039d9435febd24295245cc8122f2539
node tools/prepare.mjs ../skybreak-base
npm run build
node tools/pack.mjs
```

`dist/` is a standalone build (including uncompressed `assets/arena.glb`, `assets/effects.glb`, and `assets/audio/` so static hosts and archive exporters never drop `.gz` files or double-decompress them); `skybreak-roster.zip` contains only the files to merge into the base game. The asset loader validates GLB headers against SPA HTML fallbacks, checks `.glb.gz` as a secondary local path for overlay installs, and falls back to the pinned `millZach/skybreak@74802a4` commit only if a base-game asset is missing locally. Re-run preparation after editing the models, artwork or app so the offline cache version changes. For an overlay-only build from a clean directory, `--overlay` skips mounting the unchanged media.

The slot mappings are in `tools/roster.mjs`: Goku uses the heavy two-handed beam style, Luffy the rush style, Naruto the multi-pulse style and Ichigo the evade style. The geometry, face atlases, hair and rig generator are in `tools/models.mjs`, `tools/faces.mjs`, `tools/hair.mjs` and `tools/mesh.mjs`. The title artwork in `public/images/` is also used to build the in-game portraits.

## Verify

Run `npx playwright install chromium` once, then `npm run preview`. In a second terminal run `node tools/verify.mjs` with the preview URL if different from `http://localhost:4173/`. This validates the GLBs and checks keyboard and touch workflows against the built game.

Skybreak is the work of its original author. This mod does not grant rights to the original game or the depicted characters. Dependency notices are in `public/three-license.txt` and `public/notices.txt`.