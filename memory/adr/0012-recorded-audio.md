# ADR 0012 - Recorded audio in Web Audio

Status: Active (2026-12-27)

## Decision

Use original Sound recordings for the instrumental score, movement, iron, impacts and wood. Keep the Web Audio mixer, wind and short procedural accents. Dialogue and large captions have no voice track. The song of the disco is the one recording with a voice: it was made in Suno (model v6.1, 2026-12-29) and is cut out in one piece, never edited inside. This supersedes [ADR 0009](0009-synthesised-sound.md).

## Why

- The [sound direction](../spec/domain/look-and-feel.md#sound) calls for slide guitar and a heavy beat. The video informs the style. No audio from it ships with the game.
- Mixing the music and effects in one audio graph keeps fades, mute, tab visibility and checkpoint replay consistent across languages.
- Bundling MP3s into a plain script preserves [play from disk](0002-runs-straight-from-disk.md).

## Trade-offs

- The bundle grows by about 4.2 MB. Decoded buffers cost additional memory after the first gesture.
- `disco.mp3` is the first 72.9 s of the song «Сельская дискотека — Гусь-гопник» (Suno `af2911d6-67d1-4b7f-9d41-f3cf74dd4553`), which lies whole in `audio/source/disco.wav`. Its beat wanders by up to 40 ms around 145.25 BPM, counted from the first sample, which nobody sees. Another cut or another song needs the numbers in `dance.js` and `opening.js` counted again.
- `calm.mp3` is 16 bars, 54.08 s from 16.62 s of «Репка — Двор» (Suno `ddfab9c0-0814-41a1-baff-a068f77e5015`), whole in `audio/source/calm.wav`. Its last 60 ms fade into the 60 ms before the cut, so the end runs into the first kick. The lows below 75 Hz are 5 dB down: a phone does not play them, and at the same loudness they hid the guitar.
- Only the final MP3s belong directly in `audio/`; what they were cut from goes to `audio/source`, which the build does not read. The filename without its extension is the playback key.
