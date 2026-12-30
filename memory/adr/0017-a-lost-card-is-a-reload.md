# ADR 0017 - A lost graphics card is a reload, and phones are drawn lighter

Status: Active (2026-12-29)

Related documents:

- [ADR 0015](0015-the-webgpu-renderer.md): The renderer and its fallback. Read this before moving phones back to WebGPU.
- [Saving](../spec/domain/saving.md): Where a reload puts the player. Read this before changing what happens after a loss.

## Decision

- When the system takes the graphics card away, the page loads itself again from the last save. The picture is then the lightest one: WebGL, 0.6 of the pixels, no blur, no shadows of hair.
- A phone starts one step lighter than a computer: WebGL, a shadow map of 2048 instead of 4096, about half the grass, fewer layers of fur and 0.6 of its locks. Pixels and blur stay.
- `src/game/comeback.js` holds the rules, `ease` in `App` the three steps.

## Why

- It happened on an iPhone 12 Pro Max. The interface went on over a black picture, and nothing told the player what to do.
- Safari does not report the loss when its graphics process dies. `device.lost` stays silent, and only the next `createCommandEncoder` throws. So `App.draw` catches the error and asks the card once more.
- Building everything again on a new card would touch every texture, buffer and shader. A reload already puts the player back ([ADR 0005](0005-checkpoints-by-replay.md)).

Peak of the graphics process in Safari's engine on a Mac, the yard at 428×745 points and double density:

| Picture                             | MB  |
| ----------------------------------- | --- |
| WebGPU, everything                  | 794 |
| WebGPU, less grass and fur          | 681 |
| WebGL, everything                   | 639 |
| WebGL, less grass and fur (a phone) | 520 |
| WebGL, the lightest (after a loss)  | 480 |

- Pictures and the shadow map hardly count there: Safari puts them on the page's own account, which fell from 1.7 to 1.1 GB with the pictures of `art-small/`.

## Trade-offs

- WebGL builds its shaders slower, so the first start on a phone takes longer.
- That memory was the reason on that phone is a guess. The numbers are from a Mac.
- In a tab that has lost the card once the picture stays light until the tab is closed.
