# Easter eggs

Status: Active (2026-12-27)

Ten eggs. The credits rank the player by how many were found.

Related documents:

- [Repository structure](../../structure.md): An egg is a module that can be deleted. Read this before adding one.

| Id        | How to find it                                                           | Module       |
| --------- | ------------------------------------------------------------------------ | ------------ |
| `pecs`    | poke Ded three times                                                     | `flex.js`    |
| `sword`   | pull the kettlebell out of the stone, with testosterone of 4 500 or more | `iron.js`    |
| `ryaba`   | the golden kettlebell by the barn                                        | `iron.js`    |
| `ilya`    | the sign by the hut                                                      | `iron.js`    |
| `sun`     | click the sun                                                            | `nature.js`  |
| `gora`    | click the mountain                                                       | `nature.js`  |
| `pike`    | look into the well twice                                                 | `nature.js`  |
| `goose`   | talk to the goose behind the fence                                       | `goose.js`   |
| `kolobok` | catch Колобок: he rolls by after 55 s in the yard, then every 70 s       | `kolobok.js` |
| `disco`   | the Konami code                                                          | `disco.js`   |

- `sun` and `pike` also give 100 testosterone.
- «Осмотреться» and the space bar show everything clickable except Ded and the sun, which stay secret.
- A new egg raises `g.eggTotal`, and the ranks in `src/story/credits.js` are checked against the new total.
