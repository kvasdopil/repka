# ADR 0014 - Ded, Babka and Vnuchka are generated, then finished by code

Status: Active (2026-12-28)

## Decision

- The bodies of Ded, Babka and Vnuchka and their paint come from a generator (Tripo), not from `tools/sculpt`. `tools/hero.sh` gives them our bones, our rest stance, shade and eyes, and repairs the picture.
- We take the light mesh with a skeleton that the generator offers, 19 thousand triangles for Ded, 25 for Babka and 20 for Vnuchka, and not the full one of a million.
- They are the only bodies with pictures of their own (`look.paint`). Everybody else keeps colours in the points and noise in the shader.
- His hair and beard are sculpted. Strands stand in for the beard only while he hangs by it: the sculpted one goes down his throat for that time.
- Vnuchka's face is painted from her character sheet, not by the generator (`tools/hero/face.py`), and her calm eyes are part of that paint.

How it is done, step by step, is in [Generated bodies](../spec/project/generated-bodies.md).

## Why

- Cloth, leather, a pelt, frying pans and an old face are what distance fields are worst at, and Ded and Babka are on the screen most of the time. Vnuchka looked plainer next to them.
- The first Ded was made from the full mesh: a new net of polygons, a face, a beard and fingers built by script. The generator's own light mesh came out better, with a face that needs no repair, so those scripts are gone.
- The generator's weights are good for arms, fingers and legs only. The trunk goes by height, and what is stiff or loose is named one by one: pans, bracers, a lid, spoons, an apron that has to follow the trousers under it.
- The generator paints a face softer than the drawing it was given, on the full mesh too, and gives it under one percent of the picture. A strip of its own, painted from the sheet, is sharp and costs no credits.
- Balls set into Vnuchka's narrow sockets stood out and looked frightened at every size that was tried; the drawn eyes did not.
- Strands over the sculpted hair hid the face and made him somebody else.

## Trade-offs

- The numbers in `tools/hero/ded.py`, `babka.py` and `vnuchka.py` belong to these three meshes. Another source needs them measured again; `body.py` and `skeleton.py` stay.
- The source meshes are not in the repository. Without them only the packed bodies and the pictures can be rebuilt into the game.
- The arms of Ded, Babka and Vnuchka are 5%, 14% and 10% longer and their hands 16%, 12% and 12% larger than generated, or a bar would pass through the head.
- Light painted into a picture stays there. An evening sun was on Ded's right arm; `paint.py` takes its broad tones from the left one.
- Ded was generated on a free plan: his model is public, and it may not be used commercially. Babka was made on a paid one. Vnuchka came through the connector, which does not name the plan of the account, so her terms are not known yet. A game that earns money needs another Ded or a licence for him.
- `art.js` carries two pictures for each of them.
