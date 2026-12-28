# ADR 0014 - Ded, Babka, Vnuchka and Zhuchka are generated, then finished by code

Status: Active (2026-12-28)

## Decision

- The bodies of Ded, Babka, Vnuchka and Zhuchka and their paint come from a generator (Tripo), not from `tools/sculpt`. `tools/hero.sh` gives them our bones, our rest stance, shade and eyes, and repairs the picture.
- We take the light mesh that the generator offers, 19 thousand triangles for Ded, 25 for Babka, 20 each for Vnuchka and Zhuchka, and not the full one of a million. People come with its skeleton; Zhuchka gets hers from us (`tools/hero/beast.py`).
- They are the only bodies with pictures of their own (`look.paint`). Everybody else keeps colours in the points and noise in the shader.
- His hair and beard are sculpted. Strands stand in for the beard only while he hangs by it: the sculpted one goes down his throat for that time.
- Vnuchka's face is painted from her character sheet, not by the generator (`tools/hero/face.py`), and her calm eyes are part of that paint.
- Zhuchka stands in the game as she was drawn. Her weights come from the heat of our own bones in Blender.

How it is done, step by step, is in [Generated bodies](../spec/project/generated-bodies.md).

## Why

- Cloth, leather, a pelt, frying pans and an old face are what distance fields are worst at, and Ded and Babka are on the screen most of the time. Vnuchka and Zhuchka looked plainer next to them.
- The first Ded was made from the full mesh: a new net of polygons, a face, a beard and fingers built by script. The generator's own light mesh came out better, with a face that needs no repair, so those scripts are gone.
- The generator's weights are good for arms, fingers and legs only. The trunk goes by height, and what is stiff or loose is named one by one: pans, bracers, a lid, spoons, an apron that has to follow the trousers under it.
- The generator paints a face softer than the drawing it was given, on the full mesh too, and gives it under one percent of the picture. A strip of its own, painted from the sheet, is sharp and costs no credits.
- Balls set into Vnuchka's narrow sockets stood out and looked frightened at every size that was tried; the drawn eyes did not.
- The generator's skeleton for an animal costs credits and brings names and joints that the game would have to translate; ours fits on one line per joint.
- Strands over the sculpted hair hid the face and made him somebody else.

## Trade-offs

- The numbers in `tools/hero/ded.py`, `babka.py`, `vnuchka.py` and `zhuchka.py` belong to these four meshes. Another source needs them measured again; `body.py`, `skeleton.py` and `beast.py` stay.
- The source meshes, 51 MB for the four of them, are in the repository (`models/source`): a body cannot be fitted again without its mesh, and the generator never makes the same one twice. A clone pays for that in size; the built game does not contain them.
- The arms of Ded, Babka and Vnuchka are 5%, 14% and 10% longer and their hands 16%, 12% and 12% larger than generated, or a bar would pass through the head.
- Light painted into a picture stays there. An evening sun was on Ded's right arm; `paint.py` takes its broad tones from the left one.
- Ded was generated on a free plan: his model is public, and it may not be used commercially. Babka was made on a paid one. Vnuchka and Zhuchka came through the connector, which does not name the plan of the account, so their terms are not known yet. A game that earns money needs another Ded or a licence for him.
- `art.js` carries two pictures for each of them.
