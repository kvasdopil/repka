# ADR 0010 - Russian lines are the keys of the other languages

Status: Active (2026-12-30)

## Decision

Scenes are written in Russian, in place, as before. `src/lang/en` and `src/lang/uk` map each Russian line to an English and a Ukrainian one, and the interface looks it up when it shows the line. There are no identifiers such as `babka.greeting.2`.

`tools/lang.mjs` runs with the linter, so CI stops a Russian line that is missing in one of them, a line there that nobody says or that is too long for a phone, letters that only Russian has, and placeholders that differ.

## Why

- A scene stays readable: the joke is in the file, next to what happens on the stage.
- Saves keep the goal in Russian and mean the same in every language.
- Translation is one place (`src/ui/ui.js`), not every scene.

## Trade-offs

- Changing a Russian line means changing its key. The check says which one.
- One Russian line has one line in each language wherever it is said.
- A line put together from parts needs `tr("… {0}")`; a template literal with Russian in it is an error.
- `lang.js` is a script of its own, loaded before the page is drawn, so that no language flashes. It is 100 KB, and everybody loads all the languages.
