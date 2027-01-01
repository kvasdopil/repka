# Statistics

Status: Active (2026-12-29)

What is counted about the people who play and about what broke, and what is not.

Related documents:

- [ADR 0016](../../adr/0016-goatcounter-by-hand.md): Why GoatCounter, and why without its script. Read this before adding a counter or changing the service.
- [The tale](../domain/tale.md): Order of the quest. Read this to see where on the way a name stands.

## What is counted

| Name                                                                       | When                                                                                                                             |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/repka/`                                                                  | the page is opened, before the game loads                                                                                        |
| `platform-phone`, `platform-computer`                                      | together with it; a tablet is a phone, as it is for the layouts                                                                  |
| `ready`                                                                    | the game has loaded and waits; opened without `ready` and without an error is somebody who left, or a phone that gave up         |
| `failed`                                                                   | the game did not come up: a file is still missing after four tries, or an error, and the title says why                          |
| `loaded-again`                                                             | a file that broke on the way came on a later try; the title names the first one                                                  |
| `crashed`                                                                  | the last try in this tab died while loading, without a word: most likely the phone ran out of memory                             |
| `error: <text>`                                                            | something broke; see below                                                                                                       |
| `picture-lost`                                                             | the graphics card was lost, and the page loads again with a lighter picture; the title says what drew, how large, when and where |
| `picture-lost-away`                                                        | the same right after the page was shown again; the picture stays as it was                                                       |
| `picture-back`                                                             | the lighter picture has come up                                                                                                  |
| `picture-lost-again`                                                       | the lighter picture was lost too                                                                                                 |
| `start`, `resume`                                                          | the button on the title; a reload in the same tab presses none                                                                   |
| `join-babka`, `join-vnuchka`, `join-zhuchka`, `join-koshka`, `join-myshka` | one more in the chain                                                                                                            |
| `egg-<id>`                                                                 | an easter egg is found                                                                                                           |
| `end`                                                                      | the credits                                                                                                                      |

GoatCounter adds the browser, the system, the width of the screen, the country and the page people came from.

## Errors

- An exception nobody caught, a promise nobody caught, a file of ours that did not load, and whatever is written with `console.error`: three reports a lost graphics card and a refused shader only there.
- `error: not loaded <file>` is a connection that broke in the middle, once per page however many tries follow. Bodies, pictures and sounds go under one name for each folder, `models.js`, `art.js`, `art-small.js` and `audio.js`, and the title says which file it was. Chrome sends nothing when somebody leaves or reloads before the end. With `loaded-again` the player got over it, with `failed` they were asked to try again.
- The name holds the text of the error, so the same trouble of many people is one line. The title holds the place in the built code and the browser of the first one it happened to.
- The same error is told once per page and five different ones at most. Browser extensions and the typeface are not ours and are left out.
- `game.js:line:column` is a place in the build of that day. To read it, build that commit with a source map.

## Rules

- Only https://repka.guskov.dev counts; the old https://kvasdopil.github.io/repka/ leads there. The page still goes by the name `/repka/`, as it did at the old address. A copy on a disk, a dev machine, a fork and a browser driven by a script send nothing.
- No cookies and no identifier of ours. The one thing stored is `sessionStorage["repka-loading"]`, a mark that stands while the game loads and tells `crashed`. The same name from the same person within eight hours counts once; GoatCounter sees to that.
- The game never waits for the counter and works the same without it.
- Counting starts in `src/stats/page.js`, a script of its own that the page loads first, built for older browsers than the game. If it is blocked, the game plays without it.
- The account's name is `SITE` in the same file. While it is empty nothing is sent.
- A new event is one `count("name")` from `src/stats`. A name stays as it is, or its history breaks in two.
