# ADR 0005 - The middle of a scene is replayed, not stored

Status: Active (2026-12-30)

## Decision

A scene is one long async function. Its middle is not saved; the record holds the yard before it and the number of mini-games done. After a reload the scene is started again behind the title, muted, on autopilot and twelve times faster, until that many are done (`src/game/rewind.js`).

## Why

- Losing half an exercise to F5 was a real complaint.
- The state of a running scene is everywhere: poses, props, camera, local variables. Storing it would mean writing every scene as a state machine.
- The autopilot already exists for testing.

## Trade-offs

- Coming back takes a few seconds longer the further the scene had got.
- One frame of the hurry is long: 0.2 s of the game at 60 frames a second, 0.4 at 30 and 0.6 at 20 or less. Whatever steers towards a mark must take it in small steps, or it swings past the mark for ever. Ded's turn on the spot did, and the title stayed for good on every machine with 30 frames a second. The hurry now also gives up after 120 s of the game without another set; the longest way between two is 37 s.
- Scenes must be repeatable: the number and order of mini-games may not depend on chance or on the clock.
- Answers given in a dialogue before the checkpoint are given again by the autopilot, which takes the first one. They may change words, never progress. Мышка's question before the finale is the one exception: it comes after the last set of her scene, where the hurry is over and the player answers, and its first answer is the way the tale goes by itself.
