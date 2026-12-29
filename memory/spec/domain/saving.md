# Saving

Status: Active (2026-12-27)

A reload never costs the player a finished set.

Related documents:

- [ADR 0005](../../adr/0005-checkpoints-by-replay.md): Why half a scene is replayed instead of stored. Read this before adding state to a scene.
- [GS2 Reload](../testing/scenarios/gs2-reload.md): The scenario that proves these rules. Read this after changing any of them.

## What is kept

- `localStorage["repka-1"]`: flags, chain, bag, testosterone, goal, eggs, Ded's size and place, items already taken. Written after every scene, when a scene runs on into the next one, and when the page is left.
- During a scene, the same record as before the scene plus `at: { id, reps }`: which hotspot started it and how many mini-games are done.
- `sessionStorage["repka-live"]`: this tab was already playing.
- `sessionStorage["repka-lost"]`: how many times this tab has lost the graphics card.

## Rules

- **Reload in the same tab:** straight back to the yard, no title. In the middle of a scene, straight to the set that was next.
- **Мышка's scene runs on into the finale** (`Game.next`): from then on the record has all six in the chain and `at` is the turnip, so a reload does not wrestle her again.
- **A new visit with a record:** the title offers «Продолжить подход» and «Начать сначала».
- **«Начать заново»** is in the [menu](menu.md). It asks once more and forgets everything on the second press within three seconds. Closing the menu takes the question back.
- **The end** of the tale forgets the record.
- `localStorage["repka-lang"]`: the language, apart from the save; see [Languages](languages.md).
- **A lost graphics card** ([ADR 0017](../../adr/0017-a-lost-card-is-a-reload.md)) is a reload that the game does by itself: back to the yard or to the same set, with a lighter picture. Lost again, it stops at the title, says to close other tabs and waits for the button. Lost within three seconds after the page was shown again, it comes back with the same picture.
- With storage switched off the game works and simply does not remember. A lost card then ends in the same words on the title, without a reload.
- After a reload there is no button press, so the sound starts at the first touch.
- A change to the shape of the record must still read the old one, or take a new key.
