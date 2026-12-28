# Known gaps

Status: Active (2026-12-28)

What is not checked or not decided. Delete a line once it is closed, and put what turned out to be true into the spec.

Related documents:

- [Scenario index](../spec/testing/scenarios/index.md): What is checked. Read this to see the other side of the list.

## Not checked

- **Real phones and weak machines.** Touch is played through in headless Chrome that pretends to be a phone; a real device, its heat, its frame rate and iOS Safari were not tried.
- **Browsers other than Chrome.** WebGPU in Safari and Firefox was not tried, nor on a card that is not Apple's.
- **English by a native lifter.** The jokes and the slang were written and reread by a machine only.
- **Sound on phone speakers.** The browser mix was reviewed from a recording. The balance between the bass and effects on real phone speakers still needs a listen.
- **Ded's soles on a sharp turn.** The sole he stands on stays put for as far as an ankle goes; when he turns further than that in one go, it slips along for a few frames.
- **Difficulty by a new player.** It was tuned on a modelled player and on the author's remarks.

## Seen, not repaired

- **Babka's shirt** tears a little at the armpit from behind when both arms are up.
- **Babka in the yard** has the sun behind her, so her front is dark. She does not carry a light of her own as Ded does ([ADR 0011](../adr/0011-the-hero-carries-his-light.md)).
- **Vnuchka's portrait** next to her lines still has long loose hair; her body wears a braid.
- **Zhuchka on the kennel** stands wider than its roof: from the side her hind paws are in the air. The sculpted body did the same.
- **Ded's hair and pelt** show their large triangles when the camera is within a metre, and next to his face they look soft. A few white dots flicker at the corner of his mouth and under the brows.
- **Koshka's portrait** next to her lines is still a big ordinary cat with a neck; her tail shows its facets where it bends.
- **Myshka's portrait** next to her lines is still a cute mouse without the headband and the moustache.
- **Krot's portrait** next to his lines is still an ordinary mole with a short raised nose and clear glasses.
- **Myshka's ears** glow through also when the shade of a house or of Ded lies on them: the light in them does not ask the shadow map.

## Not decided

- **Who gets the next body.** The turnip, the goose and Колобок are still sculpted by code and look plainer next to the others ([how it is done](../spec/project/generated-bodies.md)).
- **Licence.** There is none, so by default nobody else may reuse the code or the pictures. Ded's body and his walk have terms of their own: public, not for commercial use. The terms of Vnuchka's, Zhuchka's, Koshka's, Myshka's and Krot's bodies depend on the plan of the Tripo account they were made with, and nobody has looked that up ([ADR 0014](../adr/0014-a-generated-hero.md)).
- **The bear on Ded's shoulder.** Its muzzle is a lump: the generator gave it no eyes and no teeth.
