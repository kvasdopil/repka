# ADR 0015 - three's WebGPU renderer, its effects, our materials

Status: Active (2026-12-29)

Related documents:

- [ADR 0001](0001-own-renderer-on-three.md): Why there is no game engine. Read this before looking for one again.
- [Driving the game](../spec/testing/driving-the-game.md): The `webgl` flag, which shows the fallback. Read this before changing a shader.

## Decision

- The game draws with `WebGPURenderer`. A browser without WebGPU gets WebGL 2 from the same renderer and the same shaders, and so does every phone ([ADR 0017](0017-a-lost-card-is-a-reload.md)); `?webgl` in the address asks for it.
- Shaders are written in TSL, three's shader functions in JavaScript. There is no GLSL and nothing patches three's own shaders: `LitMaterial` (`src/materials/lit.js`) has places for our paint and our light.
- Contact occlusion, sun shafts, depth of field and bloom are three's (`three/addons/tsl/display`). Two passes of the depth of field are ours (`src/engine/lens.js`): three's own let a sharp face leak into the soft background, every head wore a halo and every whisker became a fan. The haze between them and the grade at the end stay ours (`src/engine/cinema.js`).

## Why

- A yard frame at 2100×1310 on an M5 Pro takes 9 ms instead of 14, and 11 on the fallback. Most of it comes from the blur.
- The first start without a shader cache takes 3 s instead of 12, because all shaders are built at once (`Cinema.prepare`). The fallback takes 7 s.
- Four effects that were ours to tune and repair are now three's.

## Rules that keep it fast

- A number that differs between materials is a `uniform`. Written into the shader it makes another program, and programs are what the first start waits for.
- Everything that can appear later is drawn once in `src/game/warm.js`, with as many lamps as it will have.
- One more lamp in the scene changes every shader: a phone with none of them built stands still for five seconds. Spot lamps for one scene go through `app.lamps.shine` instead (`src/engine/lamps.js`): room for four of them is in all shaders from the start, and it costs nothing while they are off. At night the window and the torches take all four (`app.lamps.always`), one lamp for a whole length of fence, and a show borrows them.
- The reflection map is painted anew into the same render target when the hour moves (`app.dome`). Another target would be another texture, and every shader would be made again.
- `Batch` keeps room for more than 1024 pieces, or three writes the matrices into the shader and every batch gets its own.

## Trade-offs

- The code did not get shorter: the renderer lost thirty lines and the shaders of materials gained almost five hundred, since a TSL formula takes more lines than a GLSL one. `game.js` grew from 273 to 464 KB as sent.
- `Cinema` reaches into two private fields of the renderer, `_nodes` and `_pipelines`, and while the shaders are written it puts its own `renderObject` and `backend.draw` in front of three's. `Lens` replaces `_blur64Material` and `_blur16Material` of three's depth of field and reads four more of its private fields. An upgrade of three has to check them all.
- Shaders are written in slices of 100 ms, and the page draws itself in between: in one piece they froze the loading bar for four seconds. The first start takes about 5 % longer for it.
- The shadow map cannot change its size while the game runs: three holds on to the old one and the picture turns black.
- three's shafts end at the edge of the shadow map, so the dust beyond it is counted in `Cinema.beyond`.
