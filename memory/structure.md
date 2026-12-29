# Repository Structure

Status: Active (2026-12-29)

The map of the repository and the boundaries between its parts.

Related documents:

- [Toolchain](spec/project/toolchain.md): Commands, build inputs and outputs, deploy. Read this before touching `tools/` or CI.
- [Memory Bank principles](mbb/principles.md): Single source of truth and one file per concept. Read this before adding documents.

## Repository map

| Folder                     | Holds                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/engine`               | renderer, film look, skeleton, loading of models and textures, reduced motion                               |
| `src/materials`, `src/kit` | our shaders: skin, hair, fur, surfaces, noise; particles, marks on the ground, shapes, random               |
| `src/characters`           | how each person looks: size, eyes, hair, fur, leaves; the turnip's head in the bed                          |
| `src/world`                | the yard: ground, grass, hut, barn, fence, iron, sky                                                        |
| `src/game`                 | walking, running and jumping, camera, how talk is filmed, poses, clicks, clock, saving, statistics, warm-up |
| `src/exercises`            | five exercises, one file each, the mini-games they share, and the stage they stand on                       |
| `src/story`                | lines and the order of the tale: a file per person, entrances, a file per beat of the finale                |
| `src/eggs`                 | ten easter eggs                                                                                             |
| `src/lang`                 | the switch of languages and the English of every line                                                       |
| `src/audio`                | Web Audio playback, mix and synthesis                                                                       |
| `src/ui`, `src/styles`     | forged interface                                                                                            |
| `src/studio`               | `index.html#view-ded`: one character on a turntable, for checking looks                                     |
| `art`                      | picture sources (`src`), character sheets for people (`refs`) and the prompts that made them                |
| `audio`                    | instrumental MP3 loops and sound effects                                                                    |
| `models`                   | bodies and recorded poses, packed; `source` holds the generated meshes, not shipped                         |
| `tools`                    | build, packers, headless driver, Blender (`sculpt`; `hero` for generated bodies), recorded poses            |

`dist/` (the built game) and `build/` (raw sculpts and audio working files) are never committed.

## Boundaries

- `engine`, `materials` and `kit` know nothing about the tale. Nothing there imports from `game`, `story`, `exercises` or `eggs`.
- `Game` (`src/game/game.js`) is what scenes talk to: `say`, `wait`, `tween`, `scene`, `use`, `grow`, `join`, `egg`. A story file drives the game through it and does not reach into the renderer for effects `fx`, `cam` or `sound` already have.
- An exercise is one async function that takes `g`. It owns its set on the stage and cleans it up; it does not decide what happens next in the tale. That is the story file's job.
- An easter egg is a module that hides one thing and can be deleted without breaking the tale.
- Import cycles are lint errors.

## Memory bank boundaries

- `memory/spec/` is the source of truth for behaviour, `memory/adr/` for reasons, `memory/plans/` for open work, and the code for how it is done.
- Update the nearest `index.md` whenever a document is added, renamed, split or removed.
