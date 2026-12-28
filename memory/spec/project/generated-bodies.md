# Generated bodies

Status: Active (2026-12-28)

How a person gets a body from Tripo, from the drawing to the yard. Ded and Babka came this way.

Related documents:

- [ADR 0014](../../adr/0014-a-generated-hero.md): Why these bodies are generated and what that costs. Read this before choosing the next person.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): Where drawings and their prompts live. Read this before drawing.
- [Toolchain](toolchain.md): The commands named here. Read this before running them.

## Draw

- One sheet with the same person from the front, the side and the back: `use: "turn"` in `art/prompts.json`, the result in `art/refs` (see `babka-turn.jpg`). Cut it into three square pictures, one view each.
- The light has to be flat and white. Whatever glows in the drawing ends up painted on the skin.
- Arms away from the body, legs apart, hands open and empty, eyes in clear sockets, mouth closed.
- Nothing hangs free: braids tucked in, no long skirt. What is stiff stays away from the head and the elbows.

## Generate

In Tripo Studio. Every step costs credits, so the owner of the account is asked first, and each result is looked at from all sides before the next step is paid for. Prices are from December 2026.

| Step       | Settings                                                                                 | Credits |
| ---------- | ---------------------------------------------------------------------------------------- | ------- |
| Model      | the three views, 4K texture, material maps, removal of baked light on, privacy "Private" | 70      |
| Retopology | 10 000 quads                                                                             | 60      |
| Rig        | Mixamo skeleton                                                                          | 20      |
| Export     | GLB, 4K texture, with the skeleton                                                       | free    |

The studio was driven by hand in a browser. Tripo also has an MCP server, `https://msapi.tripo3d.ai/mcp`, with a sign-in by account; nothing was made through it yet.

The GLB goes to `build/hero/<name>/source.glb`. It is not committed, so keep a copy: without it the body cannot be fitted again.

## Fit

1. `tools/hero/unpack.py`: a line with the scale and the shift. The body becomes 2 m high, soles at zero, middle at `x = 0`.
2. `tools/hero/<name>.py`: which bone moves what, and the numbers of the stance. Start from `babka.py`; `body.py` and `skeleton.py` are shared.
3. `tools/hero/paint.py`: a function with the person's name, also when the picture needs no repair.
4. `tools/pack-art.mjs`: both pictures in `SKINS`.
5. `src/characters/looks.js`: `paint`, `fuzz: 0`, and the size of the pupil. Strands that `src/characters/hair.js` grew on the sculpted body go away.
6. `tools/hero.sh <name>`, then `npm run build -- art`.

## Look

In the studio (`index.html#view-<name>`), then in the yard, in that person's exercise and in the chain at the turnip:

- Eyes: deep enough that the lids cut them, and visible when calm.
- Arms up: shoulders do not sink, nothing stiff goes through the head, no tear at the armpit.
- Bent forward: trousers do not come through what lies over them.
- The splits and a deep squat, also for people who never do them: the belt stays as wide as it was. The generator hangs belt and belly on the thighs, and then the waist is pulled into a point; `groin` in `limbs()` says where the legs end.
- Hands: closed on iron, and lying on something when the arms are folded.
