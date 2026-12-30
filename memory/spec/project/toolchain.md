# Toolchain

Status: Active (2026-12-29)

How sources become the page, and how the page gets online.

Related documents:

- [ADR 0002](../../adr/0002-runs-straight-from-disk.md): Why everything ships as plain scripts. Read this before adding a `fetch`.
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
| `node tools/shot.mjs`                                                                                      | drives the built game in headless Chrome (macOS path)                                                        |

## What `dist/` holds

`index.html`, `style.css` (the sheets of `src/styles` joined in a fixed order), `early.js` ([statistics](statistics.md), written for older browsers), `lang.js` (English and Ukrainian lines and the switch), `game.js`, `models.js` (packed bodies and recorded poses), `audio.js` (base64 MP3 clips from `audio/`), `art.js` (pictures that shaders read, as data URIs), `art-small.js` (the same for phones) and `img/` (pictures the page shows, and `preview.jpg`).

- `img/preview.jpg` is the card that Telegram and others show under a link: poster and logo, put together by `tools/pack-art.mjs`. The `og:` tags in `src/index.html` name it by its full address, so a move of the site means a change there. The card is in Russian for `?lang=en` and `?lang=uk` too: Pages gives everybody the same file, and those who draw the card run no scripts. Telegram remembers a card; [@WebpageBot](https://t.me/WebpageBot) makes it look again.
- Pictures are repacked only when `art.js` or `art-small.js` is missing or `art` is named. After editing `art/src`, name it.
- The page takes `art-small.js` where the pointer is a finger, the same sign the layouts go by, and after a lost graphics card. Skins and things are half as wide there; ground, sky and leaves are not. For a picture of 780 by 1520 pixels `APP.renderer.info.memory.total` is about 390 MB in place of 1080; the stump, the well and the kennel are 11 of them, or 40. A new skin or thing counts four times as much in `art.js` as in `art-small.js`: look at `APP.renderer.info.memory` after adding one.
- After Ded's skeleton changes, run `tools/motion.py` too: his recorded poses are made for one body, and so is the spare walk in `models/spare`. `tools/sculpt-all.sh` leaves Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok out; naming one of them brings the old sculpted body back.
- A new style sheet has to be added to the list in `tools/build.mjs`.
- `three` stays pinned: we use some of its private parts ([ADR 0015](../../adr/0015-the-webgpu-renderer.md)), and another version may not have them.

## CI

`.github/workflows/pages.yml` runs lint, format check and build on every push to `main` and on every pull request. A push to `main` then deploys `dist/` to https://kvasdopil.github.io/repka/. CI does not play the game; [the scenarios](../testing/scenarios/index.md) are run by hand.
