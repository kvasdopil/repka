# ADR 0012 - Recorded audio in Web Audio

Status: Active (2026-12-27)

## Decision

Use original Sound recordings for the instrumental score, movement, iron, impacts and wood. Keep the Web Audio mixer, wind and short procedural accents. Dialogue and large captions have no voice track. The song of the disco is the one recording with a voice: it was made in Suno (model v6.1, 2026-12-29) and is cut out in one piece, never edited inside. This supersedes [ADR 0009](0009-synthesised-sound.md).

## Why

- The [sound direction](../spec/domain/look-and-feel.md#sound) calls for slide guitar and a heavy beat. The video informs the style. No audio from it ships with the game.
- Mixing the music and effects in one audio graph keeps fades, mute, tab visibility and checkpoint replay consistent across languages.
- Bundling MP3s into a plain script preserves [play from disk](0002-runs-straight-from-disk.md).

## Trade-offs

- The bundle grows by about 5.1 MB. Decoded buffers cost additional memory after the first gesture.
- `disco.mp3` is the first 72.9 s of the song «Сельская дискотека — Гусь-гопник» (Suno `af2911d6-67d1-4b7f-9d41-f3cf74dd4553`), which lies whole in `audio/source/disco.wav`. Its beat wanders by up to 40 ms around 145.25 BPM, counted from the first sample, which nobody sees. Another cut or another song needs the numbers in `dance.js` and `opening.js` counted again.
- `calm.mp3` is 16 bars, 54.08 s from 16.62 s of «Репка — Двор» (Suno `ddfab9c0-0814-41a1-baff-a068f77e5015`), whole in `audio/source/calm.wav`. Its last 60 ms fade into the 60 ms before the cut. The closed loop is then turned by half a beat, because the song's first beat falls there, so the file starts on the kick of beat one. The lows below 75 Hz are 5 dB down: a phone does not play them, and at the same loudness they hid the guitar.
- `pull.mp3` is 16 bars, 52.60 s from 39.573 s of «Репка — Железо» (Suno `ae4bdac4-563c-48b4-96de-31fcefc7cd04`), whole in `audio/source/pull.wav`, closed in the same way.
- The workout and the talk before it are one song, «Repka — One More Rep» (Suno `7db6d433-c4a2-4650-9cc4-fad647d3ce73`), whole in `audio/source/workout.wav`. `talk.mp3` is its first 3 bars, from 0.17 s. `workout.mp3` is 16 bars put together from 40.80-47.56 s, 27.26-34.04 s, 57.70-83.82 s and 12.90-27.26 s: two bars of the riff, the hook, the second verse with its hook, and the first verse, which runs into the hook again. The two bars are an opening that is not repeated, and what begins hot skips it. In the song itself more than 25 s without a voice follow the hook, and by then an exercise is over. The tempo of the song wanders by a percent, so its bars were made equally long, at 71.09 BPM; `BEAT` in `src/story/photo.js` is that tempo. Every joint lies 20-80 ms before a beat and leaves the hit whole.
- The yard, the workout and the pull are mixed like records, so `RECORDS` in `src/audio/music.js` holds the beats in each file, the second of the first one, and the beats of the opening if there is one. A new loop needs whole bars and its own numbers there; a first beat that is off by half puts one kick between the other's. The pitch goes with the tempo, so tracks for these should be close to 72 BPM and in D minor. An MP3 may come out a few samples longer than what went in, which is heard as a click at the joint: decode it and count.
- Only the final MP3s belong directly in `audio/`; what they were cut from goes to `audio/source`, which the build does not read. The filename without its extension is the playback key.
