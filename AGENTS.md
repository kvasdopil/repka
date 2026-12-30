Read README and `memory/index.md` before starting on a new task.

Never commit anything to git unless explicitly asked by user. A push to `main` goes live on GitHub Pages.

## Verification

Run `npm run lint` and `npm run build`; run `npm run format` after you're done with the code.
CI does not play the game. After a change to how it behaves, run the scenarios that cover it ([memory/spec/testing/scenarios/index.md](memory/spec/testing/scenarios/index.md)) and look at the pictures, at a phone's width too.

## Memory Bank (SSoT)

The memory bank lives in `memory/` and is the single source of truth for requirements, decisions, and plans. When a change makes a sentence there false, fix the sentence in the same change.

Annotated references:

- [memory/index.md](memory/index.md) — Main index. Read to find the document that owns a topic.
- [memory/mbb/index.md](memory/mbb/index.md) — Memory bank "bible": single source of truth, annotated links, indexes. Read before creating a document.
- [memory/structure.md](memory/structure.md) — Folders and the boundaries between them. Read to place code correctly.
- [memory/spec/index.md](memory/spec/index.md) — Specifications (WHAT). Read before changing how the game looks, plays or saves.
- [memory/adr/index.md](memory/adr/index.md) — ADRs (WHY). Read to avoid undoing a decision by accident.
- [memory/plans/index.md](memory/plans/index.md) — Planning rules and known gaps. Read before starting something new.

## House rules

- Lines, labels and jokes are written in Russian and get their English in `src/lang/en` and their Ukrainian in `src/lang/uk` in the same change; code, comments and `memory/` are in English.
- A comment says why the code is as it is. No TODO or FIXME: finish it, or add it to [known gaps](memory/plans/known-gaps.md).
- One file, one concern. An exercise, a person or an egg gets its own file.
