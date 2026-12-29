# Easter eggs

Status: Active (2026-12-29)

Ten eggs. The credits rank the player by how many were found.

Related documents:

- [Repository structure](../../structure.md): An egg is a module that can be deleted. Read this before adding one.

| Id        | How to find it                                                                 | Module       |
| --------- | ------------------------------------------------------------------------------ | ------------ |
| `pecs`    | poke Ded three times                                                           | `flex.js`    |
| `sword`   | pull the kettlebell out of the stone, with testosterone of 4 500 or more       | `iron.js`    |
| `ryaba`   | the golden kettlebell by the barn                                              | `iron.js`    |
| `ilya`    | the sign by the hut                                                            | `iron.js`    |
| `sun`     | walk to the fence on the left and click the sun                                | `nature.js`  |
| `gora`    | click the mountain                                                             | `nature.js`  |
| `pike`    | look into the well twice                                                       | `nature.js`  |
| `goose`   | talk to the goose behind the fence                                             | `goose.js`   |
| `kolobok` | catch Колобок: he rolls by after 55 s in the yard, then every 70 s             | `kolobok.js` |
| `disco`   | the small boombox behind the left corner of the hut, twice; or the Konami code | `disco.js`   |

- `sun` and `pike` also give 100 testosterone.
- The sun is in the frame only at the left fence, where the lens turns to it ([Camera](camera.md)). What is clicked is the painted disc: `SUN` in `src/world/sky.js` is worked out from where it is in `backdrop.jpg`, so a new painting needs new numbers there.
- The boombox is knee-high to Ded and stands on a block in the shade of the eaves: whoever looks at the hut may notice it, and nothing else points at it but the hand of the pointer.
- The first press on the boombox only chews the tape. The second one is Ded's fist on its lid, and it starts the disco. Once the egg is found, every press does. The code works from anywhere in the yard and needs a keyboard, so on a phone the boombox is the only way.
- The disco (`dance.js`, `spotlights.js`): everybody in the yard, Gus and Zhuchka too, dances in a ring round a kettlebell on the stump, five hops there and five back, then all of them pose. It lasts 32 beats of the track, and everybody goes back to where he stood. The second of darkness before it hides the shaders for four more lamps.
- «Осмотреться» and the space bar show everything clickable except Ded, the sun and the boombox, which stay secret.
- A new egg raises `g.eggTotal`, and the ranks in `src/story/credits.js` are checked against the new total.
