# Driving the game

Status: Active (2027-01-01)

How to play the built game without hands. Works in any browser console; `tools/shot.mjs` does it headless.

Related documents:

- [Seeds](seeds/index.md): Snippets that jump into the tale. Read this for what to put into a step.

## Handles

| Handle                  | Does                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `GAME.ui.auto = 60`     | pages through the lines (60 ms each) and plays the mini-games; `0` gives the controls back                         |
| `APP.speed = 6`         | game time runs six times faster; 6 is safe in exercises, 12 in dialogue                                            |
| `APP.pace.fixed = true` | keeps the picture as it is on a slow run; `APP.pace.step = 4; APP.wear(APP.pace.look)` shows a lighter one, 0 to 5 |
| `GAME.use(hotspot)`     | walks up and does it; find one with `GAME.input.hots.find((h) => h.id === "turnip")`                               |
| `GAME.day.jump()`       | goes to the hour of the present `quest` at once; do it after setting `quest` by hand                               |
| `GAME.mode`             | `title`, `play`, `scene` or `pick`                                                                                 |
| `GAME.finished`         | true on the credits, where `mode` stays `scene`                                                                    |
| `READY`                 | true when loading is over                                                                                          |

## Headless

`node tools/shot.mjs - <outdir> 1280x720 < steps.json`, where a step is `{ "js", "until", "wait", "shot" }`: run, wait for a condition (26 s at most), pause, take a picture. One run lasts 55 s at most, so long flows are split and started from seeds.

After the size come flags. The page is Russian unless `en` or `uk` is among them; with `ask` the link names no language, as on a first visit. With `webgl` it draws as in a browser without WebGPU. With `touch` it sees a phone, and a step may carry `fingers`: an expression that returns the points where fingers are now, `[[x, y, id], ...]`. An empty list lifts them all.

`index.html?time=night` holds one hour whatever the tale says; `morning`, `noon`, `evening` and `dusk` work as well.

## Traps

- `auto` set while a line is already waiting does nothing for that line: call `GAME.ui.advance()` once.
- macOS remembers shaders between runs, so a second start is always fast. To time a first one, change the shaders.
- Headless Chrome refuses the whole screen (“not granted”) to a page that is not in front, and any key sent to it puts it behind. Send `Emulation.setFocusEmulationEnabled` once and `Page.bringToFront` before every click. The size of the window stays as it was; change it by hand.
- Three runs at once are fine for checking logic. Measure frame times alone.
- The autopilot balances perfectly, so it says nothing about difficulty. For that, press the arrow keys from a delayed, imprecise reading of the needle.
