# ADR 0003 - Bodies are sculpted by code, and the packed result is committed

Status: Active (2026-12-27)

## Decision

- Bodies are signed distance fields in Python (`tools/sculpt`), meshed and skinned in Blender without its window. There are no `.blend` files. Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok are the exceptions, see [ADR 0014](0014-a-generated-hero.md).
- `models/*.bin.gz`, the simplified and packed bodies (about 7 MB), are committed. The raw sculpts in `build/` (about 39 MB) are not.

## Why

- Anatomy this exaggerated is easier to change as numbers, and a diff shows what changed.
- CI has no Blender, and a build must not need it.

## Trade-offs

- `models/` can drift from `tools/sculpt`. Whoever changes a sculpt runs `tools/sculpt-all.sh` and commits both.
- Every re-sculpt adds its files to the history; sculpt only the bodies that changed.
