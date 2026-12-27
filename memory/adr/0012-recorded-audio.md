# ADR 0012 - Recorded audio in Web Audio

Status: Active (2026-12-27)

## Decision

Use original Sound recordings for the instrumental score, movement, iron, impacts and wood. Keep the Web Audio mixer, wind and short procedural accents. Dialogue and large captions have no voice track. This supersedes [ADR 0009](0009-synthesised-sound.md).

## Why

- The [sound direction](../spec/domain/look-and-feel.md#sound) calls for slide guitar and a heavy beat. The video informs the style. No audio from it ships with the game.
- Mixing the music and effects in one audio graph keeps fades, mute, tab visibility and checkpoint replay consistent across languages.
- Bundling MP3s into a plain script preserves [play from disk](0002-runs-straight-from-disk.md).

## Trade-offs

- The bundle grows by about 2.9 MB. Decoded buffers cost additional memory after the first gesture.
- Only the final MP3s belong directly in `audio/`. The filename without its extension is the playback key.
