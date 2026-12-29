# Statistics

Status: Active (2026-12-29)

What is counted about the people who play, and what is not.

Related documents:

- [ADR 0016](../../adr/0016-goatcounter-by-hand.md): Why GoatCounter, and why without its script. Read this before adding a counter or changing the service.
- [The tale](../domain/tale.md): Order of the quest. Read this to see where on the way a name stands.

## What is counted

| Name                                                                       | When                                                            |
| -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `/repka/`                                                                  | the page is opened, before the game loads                       |
| `platform-phone`, `platform-computer`                                      | together with it; a tablet is a phone, as it is for the layouts |
| `failed`                                                                   | the game did not come up, and the title says why                |
| `start`, `resume`                                                          | the button on the title; a reload in the same tab presses none  |
| `join-babka`, `join-vnuchka`, `join-zhuchka`, `join-koshka`, `join-myshka` | one more in the chain                                           |
| `egg-<id>`                                                                 | an easter egg is found                                          |
| `end`                                                                      | the credits                                                     |

GoatCounter adds the browser, the system, the width of the screen, the country and the page people came from.

## Rules

- Only https://kvasdopil.github.io counts. A copy on a disk, a dev machine, a fork and a browser driven by a script send nothing.
- No cookies, no storage, no identifier of ours. The same name from the same person within eight hours counts once; GoatCounter sees to that.
- The game never waits for the counter and works the same without it.
- The account's name is `SITE` in `src/game/stats.js`. While it is empty nothing is sent.
- A new event is one `count("name")`. A name stays as it is, or its history breaks in two.
