# Toolchain

Status: Active (2026-12-30)

How sources become the page, and how the page gets online.

Related documents:

- [ADR 0002](../../adr/0002-runs-straight-from-disk.md): Why everything ships as plain scripts. Read this before adding a `fetch`.
- [ADR 0018](../../adr/0018-many-small-files.md): Why the page comes in small pieces and in this order. Read this before adding a file to it.
- [ADR 0003](../../adr/0003-bodies-are-sculpted-by-code.md): Why packed models are committed. Read this before re-sculpting.
- [ADR 0014](../../adr/0014-a-generated-hero.md): Where the bodies of Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok come from. Read this before running `tools/hero.sh`.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): Where the pictures come from. Read this before adding one.
- [ADR 0008](../../adr/0008-pages-from-actions.md): Why Pages is fed by Actions. Read this before changing the workflow.

## Commands

| Command                                                                                                    | Does                                                                                                         |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm ci`                                                                                                   | installs the pinned tools                                                                                    |
| `npm run build`                                                                                            | builds `dist/`                                                                                               |
| `npm run build -- art`                                                                                     | the same, and repacks the pictures from `art/src`                                                            |
| `npm run lint`, `npm run format`                                                                           | oxlint with the check of the languages (`tools/lang.mjs`), and oxfmt; `format:check` is what CI runs         |
| `node tools/art.mjs [file...]`                                                                             | makes missing or named pictures from `art/prompts.json` with the `gpt-image` CLI                             |
| `tools/sculpt-all.sh [name...]`                                                                            | sculpts bodies in Blender, then packs them into `models/`                                                    |
| `tools/hero.sh [ded] [babka] [vnuchka] [zhuchka] [koshka] [myshka] [krot]`                                 | rebuilds them from `models/source/<name>.glb` into `models/` and `art/src`                                   |
| `tools/thing.sh [kreslo] [disk] [girya] [chugun] [kost] [syr] [izba] [magnitofon] [pen] [kolodec] [budka]` | slims generated things from `models/source/<name>.glb` into `models/` and `art/src`                          |
| `blender -b --factory-startup -P tools/shlem.py`, then `node tools/pack-models.mjs shlem`                  | builds the goose's helmet into `models/` and `art/src`                                                       |
| `python3 tools/motion.py <posing.bvh> <walk.bvh>`                                                          | turns two motion capture recordings into `models/ded-moves.bin.gz`, or into a third path given (needs numpy) |
| `node tools/stretch.mjs [name...] [--from=<commit>]`                                                       | measures the skin that poses pull out of shape, before and after a fit ([when](generated-bodies.md#look))    |
| `node tools/shot.mjs`                                                                                      | drives the built game in headless Chrome (macOS path)                                                        |

## What `dist/` holds

`index.html`, `style.css` (the sheets of `src/styles` joined in a fixed order), `early.js` ([statistics](statistics.md), written for older browsers), `lang.js` (English and Ukrainian lines and the switch), `game.js`, `models/` (packed bodies and recorded poses), `audio/` (base64 MP3 clips), `art/` (pictures that shaders read, as data URIs), `art-small/` (the same for phones) and `img/` (pictures the page shows, and `preview.jpg`).

- `img/preview.jpg` is the card that Telegram and others show under a link: poster and logo, put together by `tools/pack-art.mjs`. The `og:` tags in `src/index.html` name it by its full address, so a move of the site means a change there. The card is in Russian for `?lang=en` and `?lang=uk` too: Pages gives everybody the same file, and those who draw the card run no scripts. Telegram remembers a card; [@WebpageBot](https://t.me/WebpageBot) makes it look again.
- In `models/`, `audio/`, `art/` and `art-small/` there is one script for each thing: everything whose name begins with `ded-` is in `ded.js` (`tools/write-scripts.mjs`). The build writes their names and sizes into `index.html`, so a new thing needs no line there.
- The normals of a body are packed once more for the page (`tools/slim-models.mjs`); the files in `models/` keep them whole.
- Pictures are repacked only when `art/` or `art-small/` is missing in `dist/` or `art` is named. After editing `art/src`, name it.
- The page takes `art-small/` where the pointer is a finger, the same sign the layouts go by, and after a lost graphics card. Skins and things are half as wide there; ground, sky and leaves are not. For a picture of 780 by 1520 pixels `APP.renderer.info.memory.total` is about 390 MB in place of 1080; the stump, the well and the kennel are 11 of them, or 40. A new skin or thing counts four times as much in `art/` as in `art-small/`: look at `APP.renderer.info.memory` after adding one, with the page opened from disk. three counts a picture when its shader is made, and one that comes later over a network counts as nothing.
- What has been unpacked is let go of: the text of a body, a picture or a sound is dropped as soon as it is read. Sound counts about 380 KB for each second once it is decoded, 68 MB for everything but the song of the disco. That one is 28 MB more and is decoded only for the show (`Music.unpack` and `Music.pack`).
- `index.html` asks for `game.js`, the bodies and the pictures together, eight at a time, the bodies before the pictures and the light ones first, and for the sound after them. The game starts without waiting for the rest and asks for each thing by name (`src/engine/came.js`). A file whose connection broke is asked for again after 1, 3 and 9 seconds, or as soon as the network is back. Then the title says that the connection is gone and offers «Ещё подход», which asks only for what is missing. Without sound the game starts anyway. [GS7](../testing/scenarios/gs7-broken-download.md) proves it.
- After Ded's skeleton changes, run `tools/motion.py` too: his recorded poses are made for one body, and so is the spare walk in `models/spare`. `tools/sculpt-all.sh` leaves Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok out; naming one of them brings the old sculpted body back.
- A new style sheet has to be added to the list in `tools/build.mjs`.
- `three` stays pinned: we use some of its private parts ([ADR 0015](../../adr/0015-the-webgpu-renderer.md)), and another version may not have them.

## CI

`.github/workflows/pages.yml` runs lint, format check and build on every push to `main` and on every pull request. A push to `main` then deploys `dist/` to https://kvasdopil.github.io/repka/. CI does not play the game; [the scenarios](../testing/scenarios/index.md) are run by hand.
