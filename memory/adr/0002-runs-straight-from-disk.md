# ADR 0002 - The built game runs straight from disk

Status: Active (2026-12-27)

## Decision

`dist/index.html` works when opened as a file. Code, bodies, sound and the pictures shaders read ship as plain scripts that set globals (`REPKA_MODELS`, `REPKA_AUDIO`, `REPKA_ART`). No fetch or module scripts are needed.

## Why

- Trying the game needs no server, and the same folder works on Pages, in an archive or on a stick.
- On `file://` a browser refuses `fetch` and module scripts, and a picture loaded from a file may not go to the graphics card.

## Trade-offs

- Base64 makes bodies, sounds and pictures a third larger before compression.
- The built folder is about 50 MB, of which a computer loads 39 and a phone 24. The game warms up behind the title and decodes the sound on the first gesture.
- The typeface comes from Google Fonts; without a network the fallback is shown.
