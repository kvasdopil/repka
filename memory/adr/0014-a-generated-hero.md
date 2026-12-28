# ADR 0014 - The hero's body is generated, then rebuilt by code

Status: Active (2026-12-28)

## Decision

- Ded's body and its paint come from a generator (Tripo), not from `tools/sculpt`. `tools/hero.sh` turns the generated mesh into the body the game ships: 23 thousand polygons, two pictures, our skeleton with fingers, our rest pose.
- He is the only body with pictures of its own (`look.paint`). Everybody else keeps colours in the points and noise in the shader.
- His hair and beard are sculpted. Strands stand in for the beard only while he hangs by it.

## Why

- Cloth, leather, a pelt and an old face are what distance fields are worst at, and he is on the screen all the time.
- The generated mesh cannot be used as it is: a million triangles, hidden layers under the cloth, a painted face four centimetres above the sculpted one, a beard that ends in a mash of bones. Every repair is a script, so a new source goes through the same steps.
- Polygons go where the eye goes: the face has sixteen times the density of the back, and what the generator left soft (sockets, lids, frown, nostrils) is added as numbers in `tools/hero/face_form.py`.
- Strands over the sculpted hair hid the face and made him somebody else.

## Trade-offs

- The numbers in `joints.py`, `face_form.py` and `beard_form.py` belong to this one mesh. Another source needs them measured again.
- The source mesh is not in the repository. Without it only the packed body and the pictures can be rebuilt into the game, not the body itself.
- His arms are 12% longer and his hands 16% larger than generated, or the bar would pass through his head.
- The model was made on a free plan: it is public, and it may not be used commercially. A game that earns money needs another body or a paid licence.
- `art.js` grew by about 1.6 MB.
