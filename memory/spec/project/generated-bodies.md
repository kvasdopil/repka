# Generated bodies

Status: Active (2026-12-29)

How a person, an animal or [a thing](#a-thing) comes out of Tripo, from the drawing to the yard. Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok came this way.

Related documents:

- [ADR 0014](../../adr/0014-a-generated-hero.md): Why these bodies are generated and what that costs. Read this before choosing the next person.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): Where drawings and their prompts live. Read this before drawing.
- [Toolchain](toolchain.md): The commands named here. Read this before running them.

## Draw

- Watch the character in the original clip first and put the sheet next to it. The first Koshka was paid for before that and came out a tidy cat in red trousers instead of a thing from hell. Frames of the clip stay out of the repository and out of the generator.
- One sheet with the same person from the front, the side and the back: `use: "turn"` in `art/prompts.json`, the result in `art/refs` (see `babka-turn.jpg`). Cut it into three square pictures, one view each.
- The light has to be flat and white. Whatever glows in the drawing ends up painted on the skin.
- Arms away from the body, legs apart, hands open and empty, eyes in clear sockets, mouth closed.
- Draw the front face large and even: when the generator blurs it, the game paints the face from this sheet, or from a portrait drawn for that alone (`use: "face"`).
- Bulk is described as armour, not as roundness: "a chest like two barrels" gave a cat breasts, "flat slabs of armour plate" did not.
- An animal's head on a person's body has to be described from the skull up: "the head of a mouse" gave a man with round ears and a man's nose, an egg-shaped skull that runs into a short snout did not. Give the build in numbers too, how far the fists reach and how narrow the waist is.
- A head with no neck, like the mole's, has to be told to stand upright "like a thimble", or the figure comes out hunched with the head pushed forward, and nothing can lift it later.
- What an animal is known for comes out at full length: "a goose" gave a bodybuilder with a neck like a periscope. The prompt has to say the opposite in capitals, a neck "SHORT AND ENORMOUSLY THICK", and what it must not be.
- A person with a tail lets it hang straight down, clear of the legs. The scripts lift it.
- Hands are described for each view, palms to the body and thumbs forward. Left to itself the drawing showed palms from the front and the backs of the same hands from the side, and no hand fits both.
- A ball comes out as an egg, also when the prompt asks for a sphere. "A little wider than high" brings it within a tenth; the rest is for the fitting.
- A white figure on a light sheet is cut by empty columns between the views, not by its difference from the background: that ate the head.
- A strong woman comes out as a man unless the prompt says her age, a feminine face and the shape of her jaw and brows. Make several sheets and choose.
- Nothing hangs free: braids tucked in, no long skirt. What is stiff stays away from the head and the elbows.
- A thing has a preamble of its own, `use: "thing"` (`kreslo-turn.jpg`, `girya-turn.jpg`, `kost-turn.jpg`, `syr-turn.jpg`, `izba-turn.jpg`, `magnitofon-turn.jpg`, `pen-turn.jpg`, `kolodec-turn.jpg`, `budka-turn.jpg`). What lies in the bag too has to look like its icon (`items.png`). Its proportions go into the prompt as numbers, taken from what the code builds now when somebody sits on it or holds it.
- Every ornament is looked at for signs: "a sun wheel" with six bent spokes, and one with eight curved rays, came out as a kolovrat, which neo-Nazis wear. A plain braid is safe, and the kettlebell got a turnip.
- An animal stands on all four legs in all three views, with its back level, daylight between the legs and a short tail. Its mouth is drawn a little open, or there will be nothing inside to open: tongue and fangs have to be there.

## Generate

In Tripo Studio, by hand in a browser or through its MCP server (`https://msapi.tripo3d.ai/mcp`, with a sign-in by account). Every step costs credits, so the owner of the account is asked first, and each result is looked at from all sides before the next step is paid for. Prices are from December 2026.

| Step       | Settings                                                                                 | Credits |
| ---------- | ---------------------------------------------------------------------------------------- | ------- |
| Model      | the three views, 4K texture, material maps, removal of baked light on, privacy "Private" | 70      |
| Retopology | 10 000 quads                                                                             | 60      |
| Rig        | Mixamo skeleton; people only                                                             | 20      |
| Export     | GLB, 4K texture, with the skeleton                                                       | free    |

Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok were made through the server; Ded and Babka in the browser, and the account behind the server does not hold them. The same steps there:

1. `tripo_create_image_upload_grant` and a PUT for each view, then `tripo_multiview_to_model` (v3.5, 4K, PBR, baked light removed).
2. `tripo_smart_low_poly_model` (10 000 quads, with baking), then `tripo_rig_model` (biped, Mixamo). An animal skips the rig.
3. `tripo_export_model` as GLB, then `node tools/hero/plain.mjs in.glb out.glb`: the file comes squeezed with meshopt, and Blender and `unpack.py` want plain numbers.

The server shows neither the price of a step nor the plan of the account: look both up on the site. Its bodies look along x, the browser's along z; `blender()` in `unpack.py` turns the ones it knows.

The GLB goes to `models/source/<name>.glb` and is committed, 5 to 20 MB each: without it the body cannot be fitted again. Every new version of the file stays in the history, so commit only the one that the game uses. What the scripts make of it on the way lies in `build/hero/<name>`.

## Fit

1. `tools/hero/unpack.py`: a line with the scale and the shift. The body becomes 2 m high, soles at zero, middle at `x = 0`.
2. The face, see [below](#a-sharp-face).
3. `tools/hero/armpit.py`, for arms that melted into the body, see [below](#arms-that-melted-into-the-body).
4. `tools/hero/mouth.py`, for a person whose mouth was modelled shut, see [below](#a-mouth-that-was-modelled-shut).
5. `tools/hero/<name>.py`: which bone moves what, and the numbers of the stance. Start from `babka.py`; `body.py`, `skeleton.py` and `tail.py` are shared.
6. `tools/hero/paint.py`: a function with the person's name, also when the picture needs no repair.
7. `tools/pack-art.mjs`: both pictures in `SKINS`.
8. `src/characters/looks.js`: `paint`, `fuzz: 0`, and the size of the pupil. `drawnEyes` when the painted eyes look better than the balls. Strands that `src/characters/hair.js` grew on the sculpted body go away.
9. `tools/hero.sh <name>`, then `npm run build -- art`.
10. The round portrait next to the lines, when it no longer looks like the body: a picture with `use: "bust"` and a line in `BUSTS` of `tools/pack-art.mjs`. The head, ears included, has to stay well inside the circle. Whoever has no neck needs a prompt that overrules `bust` in capitals: asked for head and shoulders, the painter set Kolobok's ball on a man's chest.

### A sharp face

The generator gives a face about one percent of a 4096 picture, and the game halves the picture. Tripo has nothing sharper: 4096 is the largest texture it made, and the full mesh has the same soft face.

- `tools/hero/enlarge.py` gives the face a strip of its own on top of the picture. A line in `FACES` holds the box round it. That alone keeps every pixel the generator painted, which is enough for Koshka's lines and hardly shows on a wrinkled face.
- `tools/hero/portrait.py` lays a large portrait on that strip (Ded, Babka, Myshka). Draw it with `use: "face"`: exactly from the front, flat light, three at once, and take the one whose proportions are closest. `FACES` pairs about 25 marks on the body with the same spots on the portrait, and an outline says how far it goes. Broad tones stay as they were; pores, wrinkles and hairs come from the portrait, into the colour and into the relief. The painted pupils have to lie under the balls of the eyes, or a second pair shows on the cheeks.
- `ears` in both `FACES` gives the ears places of their own on the strip and marks of their own on the portrait: Myshka's veins come from there.
- The largest triangles show on what is round and thin. `rounder()` in `unpack.py` cuts the chosen ones into four and bends them.
- `tools/hero/face.py` is the older way, for Vnuchka alone: it paints from the front view of her sheet.

### Arms that melted into the body

The generator joins a thick arm to the ribs from the elbow up, and Ded's pelt to the back of his arm. There is no surface between them, so no weights help: a raised arm pulls the flank along like a wing.

- `CUTS` in `tools/hero/armpit.py` holds the crease, measured on sections of the mesh. The lump is cut along it, up to a hand below the shoulder, and both sides get a skin of their own. A line there is all that another person needs.
- The new skin lies next to the face on the picture and is painted from a plain piece of the same skin, shirt or fur (`paint`): no tattoo, strap or seam in it.
- The cut must not touch a chest that stands out before the crease (`bust`), or a strip of the shirt goes with the arm.
- Slits that the generator left in the clothes are sewn up first. They gape when an arm moves, and an open one leaves a hole in the new skin.
- `cap` in `body.py` says which points are new, `below` how far under the end of the cut a point is.
- What lay on the arm and hangs on its own now, like the sides of the pelt, is drawn in to the back in `<name>.py`, or it stands out like a wing itself.

### A mouth that was modelled shut

Between the lips there is only a painted line. A jaw then drags the skin round it down: Babka's moustache went to her chin, Vnuchka's lower lip hung out like a tongue, and Ded talked with a shut mouth and a moving beard. Whoever talks needs a real one: Ded, Babka, Vnuchka and Repka have it.

- `MOUTHS` in `tools/hero/mouth.py` holds the line between the lips, corner to corner, read off a front view of the painted face, and how far the jaw reaches: up from the neck, towards the ears, to the sides. A line there is all that another person needs.
- The mesh is cut along the line. The lower lip goes with the jaw, the upper one stays, a corner takes half, so the mouth opens in an oval. Behind it come a palate, a tongue and two rows of teeth. `room` is a free place for them on the picture; Repka's has none, so hers grows by a strip on top.
- `above`, `below` and `long` are the teeth. Twelve in a row suit Babka's wide mouth; in Vnuchka's narrow one they looked like a comb, so she has eight, and longer ones. `size` makes teeth and throat larger, for a mouth as wide as Repka's, and `rise` lifts the lower row over the lip: she is seen from below, and there it would not show.
- Under a moustache the corners of the line are guessed: Ded's lie where his moustache falls over them. `chin` lets his whole beard go with the jaw.
- The new points face as the smooth skin did before the cut (`facing`), or every flat triangle round the lips shows.
- The inside is dry (roughness 1, no skin). Wet, it glitters.
- Both walls of the throat have to end in the very corner of the lips, or the sky shines through the gap.

### A person with a tail

- The name goes into `TAILED` in `skeleton.py`: fingers and a tail of six bones. `tail.py` bends the tail from the line it hangs on to the line it is worn on (`HUNG`, `WORN` in `koshka.py` and `myshka.py`).
- `turn` in `eyes()` turns the eyes outwards on a face as narrow as a wedge; `ember` in `looks.js` is the fire that never goes out, `fire: "cold"` makes it white.
- Black fur comes out grey and turns brown in a low sun; `paint.py` brings it down to soot. White skin comes out pink; there it goes white with a little blue.
- What the sun shines through, ears and a tail, is named in `<name>.py` (the `tuck` of `save()`), and `thin` in `looks.js` is the colour of that light.
- Single hairs round the outline of a painted body: `fuzz(…, true)` in `hair.js`. On skin that faces the lens they look like scratches; there it takes [locks](#a-coat-of-fur).

### A coat of fur

Koshka's skin came out like latex, whatever its roughness: black shows only by its highlights. Fur is drawn, not modelled, in two storeys: a dense short pile, and locks over it.

- `coat` in `looks.js` gives the length of the hair by bone, on her front, back and nape apart, and the colours of root and tip. `src/characters/coat.js` turns that into `comb`, a direction and a length for every vertex: down the limbs, back over the skull, along the tail, up the ears. Myshka has the same lengths in `down` and no pile, only locks.
- The pile, `src/materials/fur.js`, draws the body twenty times, each time a little further out and with fewer hairs left. The outermost layer goes first, so that the card skips what it hides. It is the undercoat: nearly black and 0.4 of the length. Alone it looks like noise.
- The locks, `src/characters/tufts.js` and `src/materials/tuft.js`, are what one sees: nine flat hairs that stand apart at the root and meet at the tip. One lock is one instance on a triangle of the skin. Muscles, breath and bones move both storeys with the same `move` as the skin.
- `tufts` in `looks.js` are the locks of a body that is combed all over. `pelts` are locks on a part of the paint: Ded's bear and his own hair, Zhuchka's mantle. `grows` picks the place by colour, roughness and mask, and the hair takes the colour of the skin under it. They also hide the large triangles.
- Hair grows only where the picture is black: claws, fangs, eyes, cloth and shackles stay bare without a mask of their own.
- The muscles have to stay readable. Locks twice as long as `coat` says are enough; with 2.7 times she is a bear.
- White hair needs light roots (`deep`), or it looks like dirt, and `mild`, or the sun burns it out.
- A lock has eight vertex buffers, all that WebGPU promises. One more attribute means packing two into one.
- `addTufts` draws fewer and wider locks the further away the camera is, and a hair is never thinner than a pixel, or it glitters. `thinCoat` leaves six layers of the pile and 0.6 of the locks.
- What it costs at 1920×1080 on an M5 Pro: the yard about 1 ms, a close-up of somebody with fur 1.5 to 3. The number of locks (`count`) is what counts, not the pixels.

### A beak

- It is drawn a little open, or there is no tongue in it. `jaw()` takes what lies under the gap, and the gap is not level: `gap` in `gus.py` gives its height along the beak, lower at the edges than in the middle.
- The head ends on a slope, higher at the nape than at the throat. A level cut through a short thick neck tears the feathers when he looks up.
- The eyes sit on the sides of the skull: balls turned outwards by more than a radian (`turn`), or only their whites show.
- White feathers come out grey. `paint.py` lifts them and takes the yellow out, and lights up the beak, which an evening turns brown.
- Feathers are dry (roughness .78 and more). At the armpit, where the picture is stretched, anything smoother glitters.

### Claws and a big belly

- Claws as long as a finger do not fit into a fist. `hold` in the last argument of `save()` says where the claws of thumb and index meet, measured from the wrist; with it `src/engine/hands.js` pinches instead of closing (`CLAWS`), and `grip` and `fist` in `src/engine/rig.js` count from that point. The tips of the fingers are the tips of the claws, found by colour in `krot.py`.
- Another mesh needs the angles of `CLAWS` and `THUMB.claws` again: they were solved for the lengths of his fingers, so that both tips land on one point.
- The snout is stiff and goes with the head, though it hangs as low as the chest.
- The belly belongs to the trunk down to the sash, and the thighs begin under it (`waist`, `groin`), or it is pulled apart when he sits.
- Oiled fur is low roughness in the picture, dry plush on the skull is high; both are set in `krot.py`. Black shows only by its highlights, so his room has a cold lamp of its own (`src/story/lair.js`).

### An animal

- No skeleton comes with it. The name goes into `BEAST` in `skeleton.py`: no fingers, a tail of six bones.
- `tools/hero/<name>.py` starts from `zhuchka.py`. The joints are measured on the mesh, left and right apart, because the generator does not stand it evenly. `beast.py` keeps the stance as it was drawn (`Stand`) and lets Blender spread the weights from bones laid along the limbs (`heat`).
- What the heat does not know is named by hand: the head ends inside the collar, the collar is one stiff ring, whatever hangs on it is a loose piece of the mesh (`piece`), and the lower jaw takes the tongue and the lower fangs along.
- A white coat shows every shadow as soot. `dark` in `save()` weakens the baked shade, `contact` in `looks.js` the one the screen adds.
- In the studio `VIEW.fn = (r, t) => POSES.quadruped(r, r.base(), t % 1)` walks it.

### A ball with arms

- The rig step knows people only, and he has no legs, so it is skipped. `kolobok.py` measures the joints of one arm with its fingers on the mesh, mirrors them and lets `heat` in `beast.py` spread the weights. The legs are bones without skin: the poses ask where they are.
- The ball is stiff and hangs on `chest`. The joints of hips, spine and chest lie in its middle, so no pose moves it off the ground. The face is a mask on `head` that slides over the crust, and `neckless` in `looks.js` keeps that slide small.
- He rolls round the joint of the hips at the height of the ball's radius (`src/eggs/kolobok.js`). A pose that lowers the hips, as `stand` does by two centimetres, makes him hop, and so does a clod: the ground under him is a mean over 80 cm.
- An egg is pressed into a ball at the end (`FLAT`): the arms are not squeezed, they come down with their shoulders.
- The simplified mesh tears teeth as small as his. `teeth.py` pushes what is left of them back into the throat, paints that dark and sets two new rows in front, the lower one on `jaw`. Their enamel lies on a free spot of the picture.
- The generator bakes bread as smooth as leather. `kolobok()` in `paint.py` lays grain into the colour and the relief, and flour on whatever looks up. Red-brown looks like raw meat in the evening: the crust goes towards yellow, and most of what `save()` calls skin is taken away.

## A thing

There are eleven: the hut `izba`, the stump `pen`, the well `kolodec`, Zhuchka's kennel `budka`, the mole's armchair `kreslo`, the plate of the guest barbell `disk`, the mammoth bone `kost`, the mouse's cheese `syr`, the boombox `magnitofon`, the kettlebell in the stone `girya`, and the plain cast-iron one, `chugun`, that all the others are. A thing has no bones, so two paid steps fall away: only the model is bought (70 credits), and the full mesh is slimmed here.

1. Draw it with `use: "thing"`, generate it from three views and export the full GLB. As it comes, squeezed (16 to 25 MB for two million triangles, 11 to 15 for half a million or one), it goes to `models/source/<name>.glb`; plain it would be 62. The plate, the cheese and the hut came with one picture as a PNG of 13 MB or more; as a JPEG it takes 3.
2. A line with the number of triangles in `tools/thing.sh`, then `tools/thing.sh <name>`: `thing.py` cuts the mesh down, lays it out anew and lets Cycles carry over the colour, the small forms, the shade, the roughness and the metal. Under a minute.
3. The generator knows no metal: brass came out with 0.04 of it, the rubbed rim of the plate with none, and leather as dry as cloth. A function under `REPAIR` in `thing.py` finds each material by its colour and its place and sets it right. A thing of one metal needs no function: `color` above one and a lower `roughness` in `look` bring back gold that came out as brown as clay (`src/world/props.js`).
4. Three pictures in `THINGS` of `tools/pack-art.mjs`, then `await thing("<name>", look)` from `src/world/thing.js`: one unit high, on its feet, front to +z.

- Whoever sits on it sits on a drawn cushion, not on the box that was there before. The mole's seat went up by 20 cm and the chair down by 24; the wall behind him moved back to make room.
- `barbell()` in `src/world/iron.js` takes a plate as well as a material, and turns every copy its own way, so that the same chip is not seen twice.
- Removing the baked light also took the white out of the bone: in the yard it looked like a clod of earth. `color` in the second argument of `thing()` makes it twice as bright.
- Look at it from where the player stands: grass hides the lowest 40 cm, and a bone seen from its narrow side is a stick.
- For something a metre long a 2K texture and 400 000 triangles are enough: the source of the bone is half as heavy as the others. The boombox was bought the same way, with 500 000.
- The three views are level, so nobody sees the thing from above, and words about it do not reach the generator. The slice of cheese came as a brick with a blunt end. Buying it again would not help: `slice_of()` under `SHAPE` in `thing.py` narrows the full mesh towards the tip before anything is baked, and `syr()` paints the end and the bottom that no view had shown.
- The hut is held up and looked at from below. What nobody drew comes back as a flat dark lid, so `OPEN` in `thing.py` takes the lid off and `src/world/izba.js` lays a floor of logs there, with a hatch: without it Ded, who carries the house on his neck, had no head. The light in the window, the barbell on the ridge and the hatch are ours; their places are shares of the height, measured on the mesh.
- One casting serves many bells: `src/world/iron.js` loads `chugun` once (a model can be read only once) and gives it coats of iron, rust and gold. The golden one drops the pictures of colour and metal and keeps the dents.
- What nobody drew from above, but the player looks down on, gets a drawing of its own: the cut of the stump is `art/refs/pen-top.jpg`, and `pen()` in `thing.py` lays it on the level top, its crack over the crack in the bark. The same stump, lower, stands under the boombox.
- The well came hollow, with a floor. Only the water in it is ours (`src/world/props.js`).
- The kennel has a flat roof because Zhuchka stands on it in the push-ups: her paws take 1.1 by 1.4 metres, and over a ridge they hung in the air. Its door looks over Ded's head to the lens there, and in the yard the grass before it is trodden down (`trod` in `src/world/grass.js`), or it would hide the door.
- What is tarred black in the drawing is a black spot from across the yard. `color` above one lifts the well and the kennel; look at them from where the player starts.
- What it stands in is sculpted to fit: the nest in the stone (`kamen` in `tools/sculpt/scenery.py`) has the size of the bell. Change one and look at the other.
- The goose's helmet is not bought but built by numbers (`tools/shlem.py`), because it has to fit one head: the wall ends where his neck grows wider than it, and the strap lies on what moves with the head and not with the jaw. It is in the measure of his body at rest, and `hat` in `src/characters/looks.js` hangs it on the bone of the head. After a change of his body, look at it from below in `doubleBiceps`: that is where a gap shows first.
- Contact occlusion comes in a small grain. Feathers and bark hide it, smooth lacquer shows it as a grid, so the helmet takes little of it (`src/characters/hat.js`).

## Look

After any change to the joints or the weights, run `node tools/stretch.mjs <name>` before committing the body: it sets the new fit against the committed one, pose by pose, and names the bones where more or less of the skin is pulled or squeezed to double or half its size.

- Only the difference counts. Babka's skirt in the splits has the largest share of all and looks right, and Kolobok's walls of crust have half of that.
- A pose that got better may have cost another one: the repair of the waist brought the splits down and took Ded sitting from 4.9 to 8.3 %. Look at whatever rose.
- It knows nothing of skin that goes through skin, of a gap or of a stiff thing that bends. For those there are the pictures.

In the studio (`index.html#view-<name>`), then in the yard, in that character's exercise and in the chain at the turnip:

- Eyes: deep enough that the lids cut them, and visible when calm.
- Neck and collar: not a black hole under the chin. What stands round the face goes into the `head` part, where the shade is weaker. A face that grows out of the body, like Repka's, stays in the `body` part, or its material ends in a jagged rim.
- Mouth: wide open (`VIEW.list[0].jaw = 1`), from the front and from both sides, and shut, when no teeth may come through the lips.
- Arms up: shoulders do not sink, nothing stiff goes through the head, no tear at the armpit, and daylight between the arm and the ribs, also from behind.
- Bent forward: trousers do not come through what lies over them.
- Standing calmly, from the front: when the thighs turn outwards and the belly hangs over them like a bag, the knee joint is not in front of the line from hip to foot. A pose turns the thigh by where the knee points at rest, so on thin legs a few centimetres decide it.
- The splits and a deep squat, also for people who never do them: the belt stays as wide as it was. The generator hangs belt and belly on the thighs, and then the waist is pulled into a point; `groin` in `limbs()` says where the legs end.
- Hands: closed on iron, and lying on something when the arms are folded or on the belt.
- An animal: the walk in slow motion, the crouch at the turnip, the head turned as far as it goes, and the open mouth from the front, where a stretched tongue or a pale throat shows.
