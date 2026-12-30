# GS3 - Getting there

Status: Active (2026-12-30)

Related documents:

- [Movement](../../domain/movement.md): The rules this proves. Read this before tuning the runner.

## Action

`GAME.cast.w.ded.go(x, z, { face, run })` to every hotspot that has a `go`, with everybody at home and again with all six in the chain, then to about thirty random points of the yard, some of them at a run.

## Assertions

- Every call resolves `true`.
- Ded ends within 0.45 m of a hotspot's spot and within 1.1 m of a free point nearest to a random one.
- `GAME.cast.w.ded.forced` is false after each: he never had to be led out of a corner.
- Nothing takes longer than about 15 s of game time.
