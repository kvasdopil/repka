# Saving

Status: Active (2026-12-30)

A reload never costs the player a finished set.

Related documents:

- [ADR 0005](../../adr/0005-checkpoints-by-replay.md): Why half a scene is replayed instead of stored. Read this before adding state to a scene.
- [GS2 Reload](../testing/scenarios/gs2-reload.md): The scenario that proves these rules. Read this after changing any of them.

## What is kept

- `localStorage["repka-1"]`: flags, chain, bag, testosterone, goal, eggs of this tale, Ded's size and place, items already taken, seconds under load. Written after every scene, when a scene runs on into the next one, and when the page is left.
- During a scene, the same record as before the scene plus `at: { id, reps }`: which hotspot started it and how many mini-games are done.
- `localStorage["repka-eggs"]`: ids of all the eggs ever found. Written the moment one is found. It is kept apart from the save, so neither the end nor starting over takes them away. Eggs in a save from before it existed are taken over when the page loads.
- `localStorage["repka-mute"]`: the sound was switched off. It is kept apart from the save, so starting over does not turn it on.
- `sessionStorage["repka-live"]`: this tab was already playing.
- `sessionStorage["repka-lost"]`: how many times this tab has lost the graphics card.
- `localStorage["repka-slow"]`: when this machine was last too slow for the blur. For two weeks the page begins with the lighter picture of a phone ([ADR 0017](../../adr/0017-a-lost-card-is-a-reload.md)), then it tries the full one again.

## Rules

- **Reload in the same tab:** straight back to the yard, no title. In the middle of a scene, straight to the set that was next.
- **Мышка's scene runs on into the finale** (`Game.next`): from then on the record has all six in the chain and `at` is the turnip, so a reload does not wrestle her again. If the player asked for a walk first, it is an ordinary record of the yard with `quest` at `final`.
- **A new visit with a record:** the title offers «Продолжить подход» and «Начать сначала».
- **What an exercise leaves in the yard** is not in the record. It follows from the chain (`traces` in `src/exercises/index.js`): with Бабка the loaded barbell lies by the hut, with Внучка the hut stands askew, with Мышка the stump is flat.
- **The hurry to that set gives up** after 120 s of the game without another set done. The player then gets the game from where it is, never a title without a button.
- **«Начать заново»** is in the [menu](menu.md). It asks once more and forgets the tale on the second press within three seconds; the eggs stay. Closing the menu takes the question back.
- **The end** of the tale forgets the record, but not the eggs. «Время под нагрузкой» in the credits is the time of all visits together, without what was spent in the menu; a record without it counts from now.
- `localStorage["repka-lang"]`: the language, apart from the save; see [Languages](languages.md).
- **A lost graphics card** ([ADR 0017](../../adr/0017-a-lost-card-is-a-reload.md)) is a reload that the game does by itself: back to the yard or to the same set, with a lighter picture. Lost again, it stops at the title, says to close other tabs and waits for the button. Lost within three seconds after the page was shown again, it comes back with the same picture.
- With storage switched off the game works and simply does not remember. A lost card then ends in the same words on the title, without a reload.
- After a reload there is no button press, so the sound starts at the first touch, unless it was switched off.
- A change to the shape of the record must still read the old one, or take a new key.
