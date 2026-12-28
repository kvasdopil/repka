# Generated bodies

Status: Active (2026-12-28)

How a person or an animal gets a body from Tripo, from the drawing to the yard. Ded, Babka, Vnuchka and Zhuchka came this way.

Related documents:

- [ADR 0014](../../adr/0014-a-generated-hero.md): Why these bodies are generated and what that costs. Read this before choosing the next person.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): Where drawings and their prompts live. Read this before drawing.
- [Toolchain](toolchain.md): The commands named here. Read this before running them.

## Draw

- One sheet with the same person from the front, the side and the back: `use: "turn"` in `art/prompts.json`, the result in `art/refs` (see `babka-turn.jpg`). Cut it into three square pictures, one view each.
- The light has to be flat and white. Whatever glows in the drawing ends up painted on the skin.
- Arms away from the body, legs apart, hands open and empty, eyes in clear sockets, mouth closed.
- Draw the front face large and even: when the generator blurs it, the game paints the face from this sheet.
- A strong woman comes out as a man unless the prompt says her age, a feminine face and the shape of her jaw and brows. Make several sheets and choose.
- Nothing hangs free: braids tucked in, no long skirt. What is stiff stays away from the head and the elbows.
- An animal stands on all four legs in all three views, with its back level, daylight between the legs and a short tail. Its mouth is drawn a little open, or there will be nothing inside to open: tongue and fangs have to be there.

## Generate

In Tripo Studio, by hand in a browser or through its MCP server (`https://msapi.tripo3d.ai/mcp`, with a sign-in by account). Every step costs credits, so the owner of the account is asked first, and each result is looked at from all sides before the next step is paid for. Prices are from December 2026.

| Step       | Settings                                                                                 | Credits |
| ---------- | ---------------------------------------------------------------------------------------- | ------- |
| Model      | the three views, 4K texture, material maps, removal of baked light on, privacy "Private" | 70      |
| Retopology | 10 000 quads                                                                             | 60      |
| Rig        | Mixamo skeleton; people only                                                             | 20      |
| Export     | GLB, 4K texture, with the skeleton                                                       | free    |

Vnuchka and Zhuchka were made through the server; Ded and Babka in the browser. The same steps there:

1. `tripo_create_image_upload_grant` and a PUT for each view, then `tripo_multiview_to_model` (v3.5, 4K, PBR, baked light removed).
2. `tripo_smart_low_poly_model` (10 000 quads, with baking), then `tripo_rig_model` (biped, Mixamo). An animal skips the rig.
3. `tripo_export_model` as GLB, then `node tools/hero/plain.mjs in.glb out.glb`: the file comes squeezed with meshopt, and Blender and `unpack.py` want plain numbers.

The server shows neither the price of a step nor the plan of the account: look both up on the site. Its bodies look along x, the browser's along z; `blender()` in `unpack.py` turns the ones it knows.

The GLB goes to `models/source/<name>.glb` and is committed, 5 to 20 MB each: without it the body cannot be fitted again. Every new version of the file stays in the history, so commit only the one that the game uses. What the scripts make of it on the way lies in `build/hero/<name>`.

## Fit

1. `tools/hero/unpack.py`: a line with the scale and the shift. The body becomes 2 m high, soles at zero, middle at `x = 0`.
2. `tools/hero/face.py`: only when the face is blurred. A line in `SHEETS` says where the crown, brows, pupils, nostrils, mouth and chin are on the sheet in `art/refs` and on the body. The face then gets a strip of its own on the picture, painted from the sheet. A sharper texture from Tripo costs credits, and its full mesh had the same soft face.
3. `tools/hero/<name>.py`: which bone moves what, and the numbers of the stance. Start from `babka.py`; `body.py` and `skeleton.py` are shared.
4. `tools/hero/paint.py`: a function with the person's name, also when the picture needs no repair.
5. `tools/pack-art.mjs`: both pictures in `SKINS`.
6. `src/characters/looks.js`: `paint`, `fuzz: 0`, and the size of the pupil. `drawnEyes` when the painted eyes look better than the balls. Strands that `src/characters/hair.js` grew on the sculpted body go away.
7. `tools/hero.sh <name>`, then `npm run build -- art`.

### An animal

- No skeleton comes with it. The name goes into `BEAST` in `skeleton.py`: no fingers, a tail of six bones.
- `tools/hero/<name>.py` starts from `zhuchka.py`. The joints are measured on the mesh, left and right apart, because the generator does not stand it evenly. `beast.py` keeps the stance as it was drawn (`Stand`) and lets Blender spread the weights from bones laid along the limbs (`heat`).
- What the heat does not know is named by hand: the head ends inside the collar, the collar is one stiff ring, whatever hangs on it is a loose piece of the mesh (`piece`), and the lower jaw takes the tongue and the lower fangs along.
- A white coat shows every shadow as soot. `dark` in `save()` weakens the baked shade, `contact` in `looks.js` the one the screen adds.
- In the studio `VIEW.fn = (r, t) => POSES.quadruped(r, r.base(), t % 1)` walks it.

## Look

In the studio (`index.html#view-<name>`), then in the yard, in that character's exercise and in the chain at the turnip:

- Eyes: deep enough that the lids cut them, and visible when calm.
- Neck and collar: not a black hole under the chin. What stands round the face goes into the `head` part, where the shade is weaker.
- Arms up: shoulders do not sink, nothing stiff goes through the head, no tear at the armpit.
- Bent forward: trousers do not come through what lies over them.
- The splits and a deep squat, also for people who never do them: the belt stays as wide as it was. The generator hangs belt and belly on the thighs, and then the waist is pulled into a point; `groin` in `limbs()` says where the legs end.
- Hands: closed on iron, and lying on something when the arms are folded or on the belt.
- An animal: the walk in slow motion, the crouch at the turnip, the head turned as far as it goes, and the open mouth from the front, where a stretched tongue or a pale throat shows.
