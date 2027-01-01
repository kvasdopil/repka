# Known gaps

Status: Active (2027-01-01)

What is not checked or not decided. Delete a line once it is closed, and put what turned out to be true into the spec.

Related documents:

- [Scenario index](../spec/testing/scenarios/index.md): What is checked. Read this to see the other side of the list.

## Not checked

- **Night on a real phone.** Torches and mist make a night frame about 1.5 ms longer than a morning one at 1920×1080 on an M5 Pro; no phone was measured.
- **Real phones and weak machines.** Touch is played through in headless Chrome that pretends to be a phone; a real device, its heat, its frame rate and iOS Safari were not tried. Weak computers were imitated by a processor held back in Chrome on an M5 Pro; no real one was measured, above all none on Windows.
- **The phone that lost its picture.** An iPhone 12 Pro Max with iOS 27.2, in Chrome, on WebGPU, went black on 2026-12-29; Safari on a Mac gives the same error when its graphics process is killed. Why the phone killed it is a guess: memory. Phones have been drawn lighter and on WebGL since ([ADR 0017](../adr/0017-a-lost-card-is-a-reload.md)). Nobody has tried that phone again; `picture-lost` and `picture-lost-again` in the [statistics](../spec/project/statistics.md) will tell.
- **Memory of a real phone.** It was measured in Safari's engine on a Mac; the simulator draws with the card of the Mac as well.
- **iOS before 16.4** cannot start the game, because `DecompressionStream` is missing there.
- **Browsers other than Chrome.** WebGPU in Safari and Firefox was not tried, nor on a card that is not Apple's.
- **The whole screen on a real display.** It was played through in headless Chrome, with and without the lock on Escape. Safari, Firefox, an iPad and an Android phone were not tried.
- **English by a native lifter.** The jokes and the slang were written and reread by a machine only.
- **Sound on phone speakers.** The browser mix was reviewed from a recording. The balance between the bass and effects on real phone speakers still needs a listen.
- **Ded's soles on a sharp turn.** The sole he stands on stays put for as far as an ankle goes; when he turns further than that in one go, it slips along for a few frames.
- **Difficulty by a new player.** It was tuned on a modelled player and on the author's remarks.

## Seen, not repaired

- **Ded's sideburns and the claws on his chest** show their large triangles when the camera is within a metre; the locks of fur cover the rest. A few white dots flicker at the corner of his mouth and under the brows.
- **Gus's shoulder feathers** lift off with a dark edge when both his arms are up.
- **Kolobok with both arms up** pulls the crust beside his face up into two walls. He only stands and rolls, so nobody sees it unless he flexes.
- **Myshka's ears** glow through also when the shade of a house or of Ded lies on them: the light in them does not ask the shadow map.

- **The torches cast no shadows.** Whoever stands between a torch and somebody else does not shade them; only the moon draws shadows at night.

## Not decided

- **Licence.** There is none, so by default nobody else may reuse the code or the pictures. Ded's body and his walk have terms of their own: public, not for commercial use. The terms of Vnuchka's, Zhuchka's, Koshka's, Myshka's, Krot's, Repka's, Gus's and Kolobok's bodies, of the mole's armchair, of the rusty plate, of the kettlebells, of the mammoth bone, of the cheese, of the hut, of the boombox, of the stump, of the well and of the kennel depend on the plan of the Tripo account they were made with, and nobody has looked that up ([ADR 0014](../adr/0014-a-generated-hero.md)).
- **The bear on Ded's shoulder.** Its muzzle is a lump: the generator gave it no eyes and no teeth.
