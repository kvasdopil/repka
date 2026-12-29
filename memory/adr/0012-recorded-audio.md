# ADR 0012 - Recorded audio in Web Audio

Status: Active (2026-12-27)

## Decision

Use original Sound recordings for the instrumental score, movement, iron, impacts and wood. Keep the Web Audio mixer, wind and short procedural accents. Dialogue and large captions have no voice track. The song of the disco is the one recording with a voice: it was made in Suno (model v6.1, 2026-12-29) and is cut out in one piece, never edited inside. This supersedes [ADR 0009](0009-synthesised-sound.md).

## Why

- The [sound direction](../spec/domain/look-and-feel.md#sound) calls for slide guitar and a heavy beat. The video informs the style. No audio from it ships with the game.
- Mixing the music and effects in one audio graph keeps fades, mute, tab visibility and checkpoint replay consistent across languages.
- Bundling MP3s into a plain script preserves [play from disk](0002-runs-straight-from-disk.md).

## Trade-offs

- The bundle grows by about 3.2 MB. Decoded buffers cost additional memory after the first gesture.
- `disco.mp3` is 43.1 s from 29.775 s of the song «Сельская дискотека — Гусь-гопник» (Suno `af2911d6-67d1-4b7f-9d41-f3cf74dd4553`), which lies whole in `audio/source/disco.wav`. Its beat wanders by up to 35 ms around 145.5 BPM, which nobody sees. Another cut or another song needs the numbers in `dance.js` counted again.
- Only the final MP3s belong directly in `audio/`; what they were cut from goes to `audio/source`, which the build does not read. The filename without its extension is the playback key.
