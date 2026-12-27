# ADR 0002 - The built game runs straight from disk

Status: Active (2026-12-27)

## Decision

`dist/index.html` works when opened as a file. Code, bodies and WebGL pictures ship as plain scripts that set globals (`REPKA_MODELS`, `REPKA_ART`); nothing is fetched and there are no module scripts.

## Why

- Trying the game needs no server, and the same folder works on Pages, in an archive or on a stick.
- On `file://` a browser refuses `fetch` and module scripts, and a picture loaded from a file taints WebGL.

## Trade-offs

- Base64 makes bodies and pictures a third larger before compression.
- Everything loads at once: about 15 MB (10 MB over the network), then roughly two seconds of warm-up behind the title.
- The typeface comes from Google Fonts; without a network the fallback is shown.
