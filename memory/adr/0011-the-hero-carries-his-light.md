# ADR 0011 - The hero carries his light and his weight with him

Status: Active (2026-12-27)

## Decision

- Ded gets a key and a rim light inside his skin and hair shaders (`src/materials/keylight.js`), with directions fixed to the lens. There are no lamps for them in the scene. `shine` in `src/characters/looks.js` says how much of it a person takes.
- Weight comes from springs on top of the poses: `src/characters/follow.js` between two poses, `src/characters/heft.js` on top of the result. Poses and scenes stay as they were written.

## Why

- The sun stands behind everybody, so faces were dark holes. A lamp in the yard would fix one angle, spoil the next, and light the ground as well.
- Every scene sets poses directly. Springs make all of them heavy at once, and no exercise had to be rewritten.
- The springs use the exact solution, so a slow frame cannot blow them up.

## Trade-offs

- The key casts no shadow. The baked occlusion holds it back in the cuts between muscles instead.
- Only Ded has both. Koshka takes a part of the light (`shine: 0.6`): black fur in the shade of the tree was a hole in the picture. Anybody else gets them with one word in `looks.js`, after a look at every scene that person is in.
- Whatever has to stay on an exact spot (feet, fists on a bar) must not go through a spring. A new contact needs the same care.
