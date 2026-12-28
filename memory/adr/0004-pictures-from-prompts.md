# ADR 0004 - Pictures are generated from prompts kept in the repository

Status: Active (2026-12-27)

## Decision

Every picture (poster, logo, panels, portraits, textures, sky) is made with the `gpt-image` CLI from `art/prompts.json`. Prompts share one `style` and one `ui` preamble. Character sheets for people, never loaded by the game, are in `art/refs` with a `ref` or `turn` preamble, and large portraits that are laid on bodies with `face`. The round portraits next to the lines are two sheets of six; one that no longer looks like its character is drawn alone with `bust`, and `BUSTS` in `tools/pack-art.mjs` lays it into its old iron frame, so the other five stay as they are. Sources in `art/src` are committed; `tools/pack-art.mjs` cuts and shrinks them.

## Why

- One preamble keeps all the pictures in one world.
- The prompt is the source: a picture can be made again larger or in another shape.

## Trade-offs

- A picture made again is never the same. Regenerate by name, look at it, and only then commit.
- The API key belongs to the CLI's own settings and never appears here.
- Nothing is taken from the original video or from other people's art.
