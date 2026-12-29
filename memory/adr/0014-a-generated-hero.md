# ADR 0014 - Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok are generated, then finished by code

Status: Active (2026-12-28)

## Decision

- The bodies of Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok and their paint come from a generator (Tripo), not from `tools/sculpt`. `tools/hero.sh` gives them our bones, our rest stance, shade and eyes, and repairs the picture.
- We take the light mesh that the generator offers, 19 thousand triangles for Ded, 25 for Babka, 27 for Krot, about 20 for each of the others, and not the full one of a million. People come with its skeleton; Zhuchka gets hers from us (`tools/hero/beast.py`).
- They are the only bodies with pictures of their own (`look.paint`). Everybody else keeps colours in the points and noise in the shader.
- His hair and beard are sculpted. Strands stand in for the beard only while he hangs by it: the sculpted one goes down his throat for that time.
- Faces get a strip of their own on the picture. Ded's and Babka's are finished with large portraits (`tools/hero/portrait.py`), Vnuchka's is painted from her character sheet (`tools/hero/face.py`), and her calm eyes are part of that paint. Koshka keeps the generator's own. Myshka has a portrait too, ears included, and her eyes are balls of white fire. Krot needs neither: he has no eyes to speak of, and the game puts black spectacles on him (`addGlasses`).
- Repka's face is a part of the bulb. It turns with the head bone, but only 0.4 of what a pose asks (`neckless` in `looks.js`), or it would slide over the chest. Her body was drawn without leaves, with cut stalks on the crown; the leaves are the ones in the bed, where the top of this same body sticks out of the ground.
- Gus is a person with a beak: people's bones, five fingers, no tail bones. His tail feathers stay with the hips.
- Zhuchka stands in the game as she was drawn. Her weights come from the heat of our own bones in Blender.
- Things may come from there too: the mole's armchair, the rusty plates of the guest barbell, all the kettlebells, the mammoth bone, the cheese, the hut, the boombox, the stump, the well and the kennel (`tools/thing.sh`). They have no bones, so we buy the model only and slim the full mesh ourselves.

How it is done, step by step, is in [Generated bodies](../spec/project/generated-bodies.md).

## Why

- Cloth, leather, a pelt, frying pans and an old face are what distance fields are worst at, and Ded and Babka are on the screen most of the time. The others looked plainer next to them.
- The first Ded was made from the full mesh: a new net of polygons, a face, a beard and fingers built by script. The generator's own light mesh came out better, with a face that needs no repair, so those scripts are gone.
- The generator's weights are good for arms, fingers and legs only. The trunk goes by height, and what is stiff or loose is named one by one: pans, bracers, a lid, spoons, an apron that has to follow the trousers under it.
- The generator paints a face softer than the drawing it was given, on the full mesh too, and gives it about one percent of the picture. More room alone changed next to nothing on Ded and Babka; a drawing laid on that room did, and costs no credits.
- Balls set into Vnuchka's narrow sockets stood out and looked frightened at every size that was tried; the drawn eyes did not.
- The generator's skeleton for an animal costs credits and brings names and joints that the game would have to translate; ours fits on one line per joint.
- Myshka's down and Krot's plush are the only things grown over a generated body: they have to light up on the outline, and a painted hair cannot do that.
- Strands over the sculpted hair hid the face and made him somebody else.

## Trade-offs

- The numbers in `tools/hero/ded.py`, `babka.py`, `vnuchka.py`, `zhuchka.py`, `koshka.py`, `myshka.py`, `krot.py`, `repka.py`, `gus.py` and `kolobok.py`, the creases in `armpit.py` and the marks in `portrait.py`, `mouth.py` and `teeth.py`, belong to these ten meshes. Another source needs them measured again; `body.py`, `skeleton.py`, `tail.py` and `beast.py` stay.
- The source meshes, 108 MB for the ten of them and 167 for the eleven things, are in the repository (`models/source`): a body cannot be fitted again without its mesh, and the generator never makes the same one twice. A clone pays for that in size; the built game does not contain them.
- The arms of Ded, Babka, Vnuchka, Koshka and Repka are 5%, 14%, 10%, 4% and 4% longer and their hands 16%, 12%, 12%, 8% and 8% larger than generated, or a bar would pass through the head. Myshka holds no bar; her hands are 10% larger only because they have to look too big. Krot and Gus are as they were generated.
- Light painted into a picture stays there. An evening sun was on Ded's right arm; `paint.py` takes its broad tones from the left one.
- Ded was generated on a free plan: his model is public, and it may not be used commercially. Babka was made on a paid one. Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus, Kolobok, the mole's armchair, the rusty plate, the kettlebells, the mammoth bone, the cheese, the hut, the boombox, the stump, the well and the kennel came through the connector, which does not name the plan of the account, so their terms are not known yet. A game that earns money needs another Ded or a licence for him.
- `art.js` carries two pictures for each of them, and `art-small.js` the same two at half the size: with all the full ones a phone needs almost a gigabyte of graphics memory.
