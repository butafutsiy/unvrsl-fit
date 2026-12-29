# TalktoFit Web Player

Source revision: https://github.com/cihataykas/talktofit-3d-exercises/tree/61230a8e997d0199d31db7978fc77ba22f13c1dd/web/src/player

The local changes in `index.ts` handle rejected skin promises during disposal and add fixed camera angles and fit the whole movement when comparing technique. The app loads the compiled player on demand. Animation data uses the same pinned upstream revision.

To rebuild from the repository root:

```sh
npm install --prefix /tmp/unvrsl-3d-build --no-audit --no-fund esbuild@0.28.2 three@0.188.0
NODE_PATH=/tmp/unvrsl-3d-build/node_modules /tmp/unvrsl-3d-build/node_modules/.bin/esbuild vendor/talktofit/index.ts --bundle --format=esm --minify --outfile=assets/exercise-3d/player.mjs
```

UNVRSL FIT's seated cable shoulder rotation uses the same pinned body rigs. Its
motion is defined in `scripts/motions/seated-cable-shoulder-internal-rotation.py`.
After regenerating the clips with that script, render the local preview with
`node scripts/render-exercise-previews.cjs /path/to/talktofit --local`.
