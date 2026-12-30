# Easter eggs

Status: Active (2026-12-30)

Ten eggs. They are a collection that outlives the tale: the credits rank the player by how many were ever found, and the menu shows the number.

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

- Every new tale hides all ten again (`g.eggs` are those of this tale, `g.found` those of all). One from an earlier tale plays its scene once more and says «Повторный подход» instead of the count, which does not go up. [Saving](saving.md) says where they are kept.
- `sun` and `pike` also give 100 testosterone.
- The sun is in the frame only at the left fence, where the lens turns to it ([Camera](camera.md)). What is clicked is the painted disc: `SUN` in `src/world/sky.js` is worked out from where it is in `backdrop.jpg`, so a new painting needs new numbers there, and a new mask of its sky (`art/src/backdrop-sky.png`). At other hours a sun or a moon is drawn in the same place; from dusk on the egg is called «Луна» and Ded has another line for it.
- The boombox is knee-high to Ded and stands on a block in the shade of the eaves: it does not catch the eye, and «Осмотреться» only hangs a «?» on it. It looks a little to the left, and Ded stops a step behind it: the sun of the morning comes low from the left, and from the front he would stand in its light.
- The first press on the boombox only chews the tape. The second one is Ded's fist on its lid, and it starts the disco. Once the egg is found, every press does. The code works from anywhere in the yard and needs a keyboard, so on a phone the boombox is the only way.
- The disco (`dance.js`, `opening.js`, `tape.js`, `solo.js`, `ring.js`, `clip.js`, `spotlights.js`) lasts 168 beats, about 70 s, and is cut to the song, which is played as it is from its first second. Everybody in the yard, Gus and Zhuchka too, has a dance of his own. Yard and disco are kept apart by a second of nothing. After the blow the music of the yard runs down like a tape, the lights blink twice and are gone, and only the wind is left. Then a key of the boombox clicks: a red light, turning reels, one lamp on it, and the song comes out of it small and thin. Gus stands before it with his back to the player. On beat 8 the lamp comes over to him, he turns round, and the song is let out in full. At the end the key jumps out, it is dark for a moment, and the yard has its own music again. The opening has 48 beats without a bass: the others join one by one, at half the speed, each picked out by a lamp and with eyes that light up. Ded joins when the song calls him («Дед качает»). At «присел» all of them go down on their haunches, they push off just before the bass, and when it comes in they are in the air. For a chorus they dance all at once, and then the song calls them by name, two beats each. In the stretch without a voice they dance one by one in front of the stump while the others clap: Gus hardbass, Vnuchka the floss, Zhuchka hunts her tail, Myshka makes the chest dance and then shows a biceps on each side, Babka goes round with a hand up, Koshka lezginka, and Ded, last and twice as long, squats and kicks. With «Тянем-потянем» comes the ring round a kettlebell on the stump, four hops there and four back, each of them off on one beat and down on the next; Zhuchka cannot hold hands, so she bounds along and turns about in the air. Then all of them pose, the song shouts the name of the show, and everybody goes back to where he stood. The four lamps are hung in the second of darkness before it. Only where that takes longer the sign flickers like a cold neon tube.
- The order of the names in the song is the order of `TURNS` in `solo.js`. The dance goes by the clock of the song, so on a slow phone the names still meet the dancers.
- The disco can be left at any beat, with «Пропустить» in the lower corner or Escape. The egg counts all the same, and the toast comes after the show, because during it the big letters say the same words.
- [«Осмотреться»](looking-round.md) marks an egg in the frame with a small «?» until it has been found once, in any tale; from then on the plate has its name. Ded is never marked. Under the pointer an egg always has its name: whoever points at it has found the thing, only not what it does.
- A new egg raises `g.eggTotal`, and the ranks in `src/story/credits.js` are checked against the new total.
