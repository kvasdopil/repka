# Looking round

Status: Active (2026-12-30)

What «Осмотреться» and the space bar show in the yard.

Related documents:

- [The tale](tale.md): What the goal line says. Read this before adding a step to the tale.
- [Easter eggs](easter-eggs.md): What hides behind a «?».
- [Touch](touch.md): Sizes of what a finger has to hit.
- [GS6 Menu](../testing/scenarios/gs6-menu.md): The scenario that proves these rules. Read this after changing any of them.

## Rules

- It answers one question first: where to go now. The plate of the goal is red-hot and larger than the others, gets its place before them and is always there. If the goal is outside the frame, it hangs at the edge behind which it is.
- There are three ranks (`Input.rank`):

| Rank  | What                                                         | Outside the frame |
| ----- | ------------------------------------------------------------ | ----------------- |
| goal  | whom or what the goal line names (`src/story/aim.js`)        | at the edge       |
| named | people who have not joined yet                               | at the edge       |
| small | things, remarks, eggs, people who already pull with the rest | not shown         |

- A small plate hangs within 44 px of its thing or not at all.
- An egg nobody has found yet says «?»: there is something here, but not what.
- No plate covers Ded, another plate or a button.
- A plate is a button, with a mouse as well. The plates stay for six seconds after the button and as long as the space bar is held; a second press, a plate or a tap on the yard takes them down.
- `aim` goes by the flags of the tale and by the bag, so an old record gets the right plate too. A new step of the tale needs its line there.
