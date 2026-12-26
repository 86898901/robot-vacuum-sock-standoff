[![make.fun bounty](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![rank](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/86898901/robot-vacuum-sock-standoff/rank.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![reward](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/86898901/robot-vacuum-sock-standoff/reward.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)

# High Noon on the Rug

The sheriff has a full charge. The outlaw has a reinforced toe. The dust bunny has picked a terrible time to cross the rug.

This wordless make.fun entry uses a low hat brim, a tilted cuff and two opposing glares to sell the showdown at thumbnail size. A window lights the rug like a stretch of desert.

## Approach

`main.ts` draws the scene from curves, polygons and ellipses with a scanline rasterizer. It averages nine samples per pixel, applies the PNG Sub filter and compresses the result with Node’s built-in zlib. A fixed seed keeps the rug texture and dust motes reproducible. Rendering works offline without packages, fonts or external assets.

## Render

Use Node.js 22.6 or later with TypeScript stripping enabled.

```sh
OUTPUT_DIR=./out node --experimental-strip-types main.ts
```

Open `out/entry.png` to view the 1024 × 1024 picture. Omitting `OUTPUT_DIR` writes to `/output/entry.png`.

## Test

```sh
node --experimental-strip-types --test tests/*.test.mjs
```

The test renders into a temporary directory, verifies a single PNG under 1 MiB, checks its signature and dimensions, and decodes the RGB scanlines to count distinct colors. It removes the temporary directory afterward.
