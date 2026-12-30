# GS7 - A broken download

Status: Active (2026-12-30)

Related documents:

- [Toolchain](../../project/toolchain.md): What the page loads and how often it tries. Read this when an assertion looks wrong.
- [Statistics](../../project/statistics.md): What is counted on the way. Read this to find the same trouble among the players.

## Setup

- `dist/` behind any local server, 390×844 and 844×390 with touch. In the developer tools, block the request for `models/ded.js`; a server that closes the connection halfway through the file is closer to life.

## Action

1. Open the page, and let `models/ded.js` through after the first try.
2. Open it again and keep the file blocked until the title speaks. Switch the language, let the file through, press «Ещё подход».
3. The same, but let the network come back (offline and online again) instead of pressing.
4. Block everything in `audio/`.
5. Hold `audio/calm.js` back for ten seconds and press the button on the title before it comes.
6. Hold everything in `art-small/` back until the shaders are ready, some 15 seconds.

## Assertions

- Step 1: the game comes up by itself, and nothing was said.
- Step 2: after about 15 seconds the loading bar gives way to «Вес сорвался» and one button, in both languages, inside the screen both ways up. After the press only `models/ded.js` is asked for, and the game comes up.
- Step 3: the game comes up without a press.
- Step 4: the game comes up at once and without sound.
- Step 5: the yard is quiet at first, and the music comes in by itself.
- Step 6: the button is not there before the pictures are, and nobody in the yard is white, black or bare.
- The bar moves from the first seconds on, and «Не поднялось» is never seen.
