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
- The sun is in the frame only at the left fence, where the lens turns to it ([Camera](camera.md)). What is clicked is the painted disc: `SUN` in `src/world/sky.js` is worked out from where it is in `backdrop.jpg`, so a new painting needs new numbers there, and a new mask of its sky (`art/src/backdrop-sky.png`). At other hours a sun or a moon is drawn in the same place; from dusk on the egg is called «Луна» and Ded has another line for it.
- The boombox is knee-high to Ded and stands on a block in the shade of the eaves: it does not catch the eye, and «Осмотреться» names it like everything else.
- The first press on the boombox only chews the tape. The second one is Ded's fist on its lid, and it starts the disco. Once the egg is found, every press does. The code works from anywhere in the yard and needs a keyboard, so on a phone the boombox is the only way.
- The disco (`dance.js`, `solo.js`, `clip.js`, `spotlights.js`) lasts 64 beats of the track, which is its loop twice. Everybody in the yard, Gus and Zhuchka too, has a dance of his own. First they dance all at once, then one by one in front of the stump while the others clap: Gus hardbass, Vnuchka the floss, Zhuchka hunts her tail, Myshka makes the chest dance, Babka goes round with a hand up, Koshka lezginka, and Ded, last and twice as long, squats and kicks. Only then comes the ring round a kettlebell on the stump, three hops there and three back. Then all of them pose, and everybody goes back to where he stood. In the second of darkness before it the sign flickers like a cold neon tube, and the four lamps are hung.
- The disco can be left at any beat, with «Пропустить» in the lower corner or Escape. The egg counts all the same, and the toast comes after the show, because during it the big letters say the same words.
- «Осмотреться» and the space bar show everything clickable except Ded, who stays secret. The sun and the mountain are named only while they are in the frame.
- A new egg raises `g.eggTotal`, and the ranks in `src/story/credits.js` are checked against the new total.
