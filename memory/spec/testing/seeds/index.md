# Seed Index

Status: Active (2026-12-28)

Starting points for scenarios. Start the game first (press the button `#start`), wait for `GAME.mode === "play"`, then run the snippet.

Related documents:

- [The tale](../../domain/tale.md): What each `quest` value means. Read this to pick a seed.
- [Scenario index](../scenarios/index.md): Who uses these. Read this before changing one.

| Seed | State                           | Snippet                                                                                                                                                                        |
| ---- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1   | everything ahead                | nothing                                                                                                                                                                        |
| S2   | barbell next                    | `GAME.flags.quest = "babka"`                                                                                                                                                   |
| S3   | pull-ups next, cream in the bag | `GAME.flags.quest = "koshka"; GAME.flags.creamAsked = true; GAME.ui.have = ["cream"]; for (const n of ["babka", "vnuchka", "zhuchka"]) GAME.ui.join(n); GAME.ui.setTest(5000)` |
| S4   | everybody is here               | `GAME.flags.quest = "final"; for (const n of ["babka", "vnuchka", "zhuchka", "koshka", "myshka"]) GAME.ui.join(n); GAME.ui.setTest(9000)`                                      |

A seed set by hand is stored only after the next scene. Before a reload, run `await GAME.scene(async () => 0)`.
