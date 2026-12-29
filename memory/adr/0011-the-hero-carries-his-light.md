# ADR 0011 - The hero carries his light and his weight with him

Status: Active (2026-12-29)

## Decision

- Ded and the others in the yard get a key and a rim light inside their skin and hair shaders (`src/materials/keylight.js`), with directions fixed to the lens. There are no lamps for them in the scene. `shine` in `src/characters/looks.js` says how much of it a person takes.
- Weight comes from springs on top of the poses: `src/characters/follow.js` between two poses, `src/characters/heft.js` on top of the result. Poses and scenes stay as they were written.

## Why

- The sun stands behind everybody, so faces were dark holes. A lamp in the yard would fix one angle, spoil the next, and light the ground as well.
- Every scene sets poses directly. Springs make all of them heavy at once, and no exercise had to be rewritten.
- The springs use the exact solution, so a slow frame cannot blow them up.

## Trade-offs

- The colour of the key and the rim follows the hour (`DAY` in the same file). At night the key is warm, as if it came from the torches; their lamps alone reach a face only from behind.
- The key casts no shadow. The baked occlusion holds it back in the cuts between muscles instead.
- Only Ded has both the light and the springs. The light goes to the others by one number in `looks.js`: without it Babka and Vnuchka had grey faces in front of the sun. Koshka takes the most (`shine: 1.1`), because black fur in the shade was a hole in the picture; Zhuchka and Gus little, because white gets blown out. Myshka has none for the same reason, Krot has a lamp in his room. After changing a number, look at every scene that person is in.
- Whatever has to stay on an exact spot (feet, fists on a bar) must not go through a spring. A new contact needs the same care.
