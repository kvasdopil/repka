# GS1 - The whole tale

Status: Active (2026-12-30)

Related documents:

- [The tale](../../domain/tale.md): The order this scenario follows. Read this when a step fails.
- [Camera](../../domain/camera.md): What the shots must show. Read this when a picture looks wrong.

## Setup

- Seed S1, autopilot on, speed 6. Split by person when a run would pass 55 s.

## Action

Use the hotspots in order: `turnip`, `babka`, `vnuchka`, `chalk`, `vnuchka`, `zhuchka`, `bone`, `zhuchka`, `koshka`, `cream`, `koshka`, `myshka`, `cheese`, `myshka`. The last one runs on to the credits by itself, because the autopilot takes the first answer.

## Assertions

- After each person, `quest`, the team and testosterone are as in the table of the tale.
- The goal names the next step.
- `GAME.finished` is true at the end, the credits are visible, and the record in storage is gone.
- `GAME.flags.met` names each of the five once, in the order of the tale.
- Pictures of every talk and of the finale: a face is never hidden behind somebody, and never cut off.
- With the second answer («Сперва обойду двор») the yard comes back: `mode` is `play`, `quest` is `final`, Мышка stands last in the chain, the goal sends to the turnip, an egg can be found, and `turnip` leads to the credits.
- Nothing in the console.
