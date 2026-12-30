# ADR 0018 - The page comes in many small files, and the game does not wait for the last one

Status: Active (2026-12-30)

Related documents:

- [ADR 0002](0002-runs-straight-from-disk.md): Why the files are scripts. Read this before replacing them with a `fetch`.
- [ADR 0015](0015-the-webgpu-renderer.md): What the warm-up does while the files come. Read this before changing the order of the start.
- [Toolchain](../spec/project/toolchain.md): What lies where in `dist/`. Read this before adding a file.

## Decision

- Bodies, pictures and sounds are one script for each thing (`models/ded.js`, `art-small/ded.js`), eight of them on the way at a time. The loading bar moves with each one that has come.
- The game starts as soon as its own code is there. It unpacks what has come and waits only for the thing it is about to use (`src/engine/came.js`). Shaders are built while pictures are still on their way: a shader does not ask what is painted on a picture.
- Sound is asked for last. The button does not wait for it, and the music begins when its file has come.
- Pictures of skins and things are WebP, and the page gets normals as a point on an octahedron, two numbers of 11 bits.

## Why

By 30 December 2026 the title had been opened on 33 phones and had become ready on 19, against 16 of 18 computers. Three people had a connection that broke in the middle of a file, and one file had 11 MB. The bar stood at nothing until everything was there.

Measured in headless Chrome as a phone, with the processor slowed down four times:

|                                        | Before       | After          |
| -------------------------------------- | ------------ | -------------- |
| Needed before the button, as sent      | 20.2 MB      | 13.9 MB        |
| The bar begins to move (8 Mbit/s)      | 20.9 s       | 2 s            |
| The button is there (8 Mbit/s)         | 31.3 s       | 18.8 s         |
| The button is there (80 Mbit/s)        | 13.4 s       | 12.2 to 13.2 s |
| What a broken connection takes with it | up to 8.5 MB | up to 0.6 MB   |

- Most of the gain is the work that is now done during the download, about 6 s of it. Sound after the start is worth about 4 s, lighter pictures and normals about 2.
- No normal turns by more than 0.12 degrees. A WebP is as close to its source as the JPEG was at the size of a phone, and at most 0.5 dB further at full size.

## Trade-offs

- A WebP takes the processor half as long again as a JPEG: 0.45 s more for all pictures of a slow phone. It is paid back below about 30 Mbit/s.
- With a fast connection little is won: there the start is shaders.
- A picture for the ground, the sky and the leaves stays a JPEG: grain does not get smaller in WebP.
- Krot, his lair, the armchair and Kolobok are seen only at the end and still come before the button, about 2 MB. Their shaders have to be built at the start, and somebody who reloads in the middle of the finale would see them bare.
- The numbers are from a computer that plays a phone. No real phone was timed.
