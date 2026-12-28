# GS1 - The whole tale

Status: Active (2026-12-28)

Related documents:

- [The tale](../../domain/tale.md): The order this scenario follows. Read this when a step fails.
- [Camera](../../domain/camera.md): What the shots must show. Read this when a picture looks wrong.

## Setup

- Seed S1, autopilot on, speed 6. Split by person when a run would pass 55 s.

## Action

Use the hotspots in order: `turnip`, `babka`, `vnuchka`, `chalk`, `vnuchka`, `zhuchka`, `bone`, `zhuchka`, `koshka`, `cream`, `koshka`, `myshka`, `cheese`, `myshka`. The last one runs on to the credits by itself.

## Assertions

- After each person, `quest`, the team and testosterone are as in the table of the tale.
- The goal names the next step.
- `GAME.finished` is true at the end, the credits are visible, and the record in storage is gone.
- `GAME.flags.met` names each of the five once, in the order of the tale.
- Pictures of every talk and of the finale: a face is never hidden behind somebody, and never cut off.
- Nothing in the console.
