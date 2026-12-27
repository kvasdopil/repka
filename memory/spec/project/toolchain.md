# Toolchain

Status: Active (2026-12-27)

How sources become the page, and how the page gets online.

Related documents:

- [ADR 0002](../../adr/0002-runs-straight-from-disk.md): Why everything ships as plain scripts. Read this before adding a `fetch`.
- [ADR 0003](../../adr/0003-bodies-are-sculpted-by-code.md): Why packed models are committed. Read this before re-sculpting.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): Where the pictures come from. Read this before adding one.
- [ADR 0008](../../adr/0008-pages-from-actions.md): Why Pages is fed by Actions. Read this before changing the workflow.

## Commands

| Command                          | Does                                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm ci`                         | installs the pinned tools                                                                             |
| `npm run build`                  | builds `dist/`                                                                                        |
| `npm run build -- art`           | the same, and repacks the pictures from `art/src`                                                     |
| `npm run lint`, `npm run format` | oxlint with the check for English lines (`tools/lang.mjs`), and oxfmt; `format:check` is what CI runs |
| `node tools/art.mjs [file...]`   | makes missing or named pictures from `art/prompts.json` with the `gpt-image` CLI                      |
| `tools/sculpt-all.sh [name...]`  | sculpts bodies in Blender, then packs them into `models/`                                             |
| `node tools/shot.mjs`            | drives the built game in headless Chrome (macOS path)                                                 |

## What `dist/` holds

`index.html`, `style.css` (the sheets of `src/styles` joined in a fixed order), `lang.js` (English lines and the switch), `game.js`, `models.js` (packed bodies), `audio.js` (base64 MP3 clips from `audio/`), `art.js` (pictures that WebGL reads, as data URIs) and `img/` (pictures the page shows).

- Pictures are repacked only when `art.js` is missing or `art` is named. After editing `art/src`, name it.
- A new style sheet has to be added to the list in `tools/build.mjs`.
- `three` stays pinned: the materials patch its shader chunks, and another version may not have the same lines.

## CI

`.github/workflows/pages.yml` runs lint, format check and build on every push to `main` and on every pull request. A push to `main` then deploys `dist/` to https://kvasdopil.github.io/repka/. CI does not play the game; [the scenarios](../testing/scenarios/index.md) are run by hand.
