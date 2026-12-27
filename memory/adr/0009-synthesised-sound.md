# ADR 0009 - All sound is synthesised

Status: Deprecated (2026-12-27)

[ADR 0012](0012-recorded-audio.md) supersedes this decision and covers the recorded instrumental score and effects.

## Decision

Thuds, iron, growls, gibberish voices and the music are made with Web Audio in `src/audio`. There are no sound files.

## Why

- No licences to track and nothing more to load.
- A sound can follow the game: a growl rises with the weight, the phonk gets louder with each level of hell.

## Trade-offs

- It sounds rougher than recordings. The checklist of [Serion89/gamedev](https://github.com/Serion89/gamedev) asks for real recordings; this is a known departure from it.
- The mix goes through a limiter; new sounds are checked for clipping.
