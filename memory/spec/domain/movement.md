# Movement

Status: Active (2026-12-30)

How people cross the yard.

Related documents:

- [ADR 0007](../../adr/0007-a-heavy-run-that-obeys.md): Why there is no sliding. Read this before adding momentum.
- [Camera](camera.md): How the lens follows. Read this before touching the shake of a step.
- [ADR 0013](../../adr/0013-poses-from-a-recording.md): Why the posing and the swagger are recorded and the steps are not. Read this before adding a recorded movement.

## Ded

- One click: he walks, at 2.3 m/s, less than two steps a second. A double click: he charges at 5.4 m/s, and that is a run.
- Weight is in the step (dust, marks, thuds, a leaning torso) and in the turns. Full speed takes about a third of a second, so does a stop, and he ends where the click was. A click beyond the fence takes him to the fence.
- He turns about in about a second, and a turn neither starts nor ends at once. The eyes go first, the chest follows, the feet come last; he starts walking slowly while he still turns.
- Only a run ends in a skid with furrows, a thud and a shake.
- He takes a corner only when the way to the next one is clear, and never stays stuck: after 0.35 s against a wall he is led along the route.

At a walk his arms come after his legs, not with them.

The numbers are the constants at the top of `src/game/runner.js`; how a run starts and ends is `src/game/sprint.js`.

## The gait

Everybody on two legs has the same one (`src/game/gait.js`). The speed decides how long a step is and how long a foot stands. It does not decide whether this is a walk or a run: a walk stays a walk at any speed, and only who was told to run runs.

- In a walk one foot is always down, and the other passes low over the ground. Arms hang from the shoulder and swing like two buckets, hands no higher than the belt. Hands that are busy in the pose somebody stands in (Babka's fists on her belt, the cat's folded arms) stay where they are and ride along with the hips or the chest.
- Ded's trunk, head and arms in a walk are a recorded giant's (`walk` in `models/ded-moves.bin.gz`): shoulders against hips, all of him over the leg that stands.
- At a run the elbows bend and the fists go between hip and belly, never up to the chest.
- No arm ever locks, in a walk or in any other pose: bones that lie in one line show an elbow that has gone through and points forward. An arm that hangs keeps a bend of about 30°, one that holds something may stretch to 20°, where it looks straight (`reach` in `src/engine/rig.js`).

- A standing foot does not slide. It comes down on the heel, lies flat and rolls off over the ball of the foot; while the legs change pace it is lifted, not dragged. When he turns, the sole he stands on stays where it is for as far as an ankle goes.
- A standing leg is nearly straight, and the hips ride as high as it lets them. At a run he sinks into the step and flies out of it.
- The hip drops a little on the side that has no ground, and the shoulders turn against the hips. The other way round is a limp.
- Once he has arrived he stands, and his arms stay near his hips (`look.spread`), palms to the thighs. Arms that fly out at every stop look like a penguin.
- He leans into a start and takes a stop with his legs: the trunk does not bow and does not swing past upright. Steps on the spot belong to a turn and end with it, also when a new order cuts the turn short.

## Weight

Between poses Ded moves like something heavy (`look.heft`):

- Hips set off first, the chest trails them, the head comes last, and all of it swings a little past the mark (`src/characters/follow.js`). Feet go straight to their place. Fists that hold iron do not swing.
- His shoulders go up with his arms, each with its own; with the arms down they stay low and out of his face (`look.shrugs`).
- A step, a wall and the end of a charge send a blow up his spine. Standing, he moves from leg to leg; tired, he puffs; under a load he struggles; talking, he hammers the words in with a fist (`src/characters/heft.js`).
- Left alone, he goes through a bodybuilder's posing routine, whole or in part, flexes, cracks his neck, rolls his shoulders or strokes his beard (`src/game/flex.js`). Before he poses he turns to the camera; the neck, the shoulders and the beard he does whichever way he stands. A click or a talk ends it at once.

## In the air

Whoever jumps, falls or is thrown goes through `src/game/leap.js`: Кошка off the tree, Жучка onto the kennel, Ded off the stump, the family, Крот and the turnip in the finale.

- The hips follow one parabola and the body turns about them, not about its soles.
- Limbs are never frozen: a jumper crouches, stretches, tucks in for a somersault and opens before the ground; somebody thrown flails.
- A landing gives way and comes back. Nobody is put on the ground from the air by a cut.
- The top of the arc stays inside the picture, below the black bar.

Whoever is on the ground when the turnip hits it, with its fists, its squat or its backside, goes through `src/game/toss.js`:

- Nobody is ready for it. The knees give way, the body goes up crooked with a foot ahead and both arms looking for something to hold on to, and the landing goes into the knees.
- Whoever lies there goes up hips first. Shoulders, heels and hands follow a moment later, on the way up and on the way down.
- Hands that hold something over the head stay on it, and whoever is carried runs in the air.
- The next shot waits until they are down.
- The turnip itself lands on the ground, not over it: its back goes on for a moment, and so do its leaves.

The turnip climbs out of the bed by its own strength, in `src/story/climb.js`. Nothing raises it:

- It heaves on its fists twice. The first time the edge gives way under one of them, and it sinks back.
- Then one boot comes over the edge, the arms push for as long as they reach, the other boot follows, and with its hands on its knees it gets up out of a deep squat.
- A fist or a boot that is down stays where it is until it is lifted. The hips go only as far as the arms that hold them reach.
- Every boot that comes down kicks the yard and whoever lies in it. The leaves come after the head.

Whoever jumps to music, at the [disco](easter-eggs.md), goes through `src/game/hop.js`, which works every moment out from the beat:

- The hips have their speed before the feet leave the ground. They come up out of a crouch, the heel lifts before the toes do, and the same way back: toes, heel, knees.
- Legs in the air are drawn up, never straight down with flat soles: that is a figure somebody lifts.
- Feet that are down do not move. Whoever hops sideways is under way before he leaves the ground, keeps his speed in the air and sways past his feet when he lands.
- A beast goes off its hind legs and comes down on its front ones.
- Hips and feet of a jumper are where the beat has them in the same frame (`firm`). The blend between poses would leave them hanging in the air for a moment.

## Everybody else

They walk (`src/game/walker.js`) with the same gait. Beasts have their own on four legs.

Left alone, they flex now and then (`src/game/flex.js`). Myshka warms up instead, always in the same order (`src/game/stretch.js`): bends to the sides, a double biceps, a stretch with a yawn, turns with the elbows out, a most muscular. A talk ends it at once.

- Shoulders like hers do not let an arm go up. In a stretch the upper arm stays on the line of the shoulders, the trunk leans and turns, and only the forearm goes over the head.
