# ADR 0010 - Russian lines are the keys of the English ones

Status: Active (2026-12-27)

## Decision

Scenes are written in Russian, in place, as before. `src/lang/en` maps each Russian line to an English one, and the interface looks it up when it shows the line. There are no identifiers such as `babka.greeting.2`.

`tools/lang.mjs` runs with the linter, so CI stops a Russian line without English, English that nobody says, and placeholders that differ.

## Why

- A scene stays readable: the joke is in the file, next to what happens on the stage.
- Saves keep the goal in Russian and mean the same in both languages.
- Translation is one place (`src/ui/ui.js`), not every scene.

## Trade-offs

- Changing a Russian line means changing its key. The check says which one.
- One Russian line has one English line wherever it is said.
- A line put together from parts needs `tr("… {0}")`; a template literal with Russian in it is an error.
- `lang.js` is a script of its own, loaded before the page is drawn, so that no language flashes. It is 40 KB, and Russian players load it too.
