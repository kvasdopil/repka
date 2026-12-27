# Movement

Status: Active (2026-12-27)

How people cross the yard.

Related documents:

- [ADR 0007](../../adr/0007-a-heavy-run-that-obeys.md): Why there is no sliding. Read this before adding momentum.

## Ded

- One click: he runs. A double click: he charges.
- Weight is in the step (dust, marks, thuds, a leaning torso), not in the controls. Full speed takes about a quarter of a second, a stop about a third, and he ends where the click was.
- Only a charge ends in a skid with furrows, a thud and a shake.
- He takes a corner only when the way to the next one is clear, and never stays stuck: after 0.35 s against a wall he is led along the route.

The numbers are the constants at the top of `src/game/runner.js`; the gait is `src/game/sprint.js`.

## Everybody else

They walk (`walker.js`, `gait.js`): long stance, feet that slam, shoulders behind the hips.

## Camera

It follows Ded, looks slightly ahead of him, and shakes with weight. A close-up picks an angle nobody stands in.
