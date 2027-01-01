# ADR 0017 - A lost graphics card is a reload, and phones and weak computers are drawn lighter

Status: Active (2027-01-01)

Related documents:

- [ADR 0015](0015-the-webgpu-renderer.md): The renderer and its fallback. Read this before moving phones back to WebGPU.
- [Saving](../spec/domain/saving.md): Where a reload puts the player. Read this before changing what happens after a loss.

## Decision

- When the system takes the graphics card away, the page loads itself again from the last save. The picture is then the lightest one: WebGL, 0.6 of the pixels, no blur, no shadows of hair.
- A phone starts one step lighter than a computer: WebGL, a shadow map of 2048 instead of 4096, about half the grass, fewer layers of fur and 0.6 of its locks, a new shadow map only for every second frame. Pixels and blur stay.
- A weak computer starts the same way, but on WebGPU: four cores or fewer, 4 GB or less, or too slow for the blur within the last two weeks. Nobody knows beforehand what a card can do, so these are only signs.
- Everybody else starts with the full picture. `src/engine/pace.js` measures the frames and takes away one step after another.
- Without a graphics card the processor draws. The game starts on the lightest step then, and the title says to switch hardware acceleration on.
- `src/index.html` decides how light the start is (`ease`, 0 to 2), because the pictures depend on it. `src/game/comeback.js` holds the rules for a loss.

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

What makes a slow computer slow, Chrome on an M5 Pro with its processor held back, 1366×768, frames in a second. A weak card was played by drawing nine times the pixels:

| Machine                   | Before | Now |
| ------------------------- | ------ | --- |
| Processor 6 times slower  | 40     | 56  |
| Processor 12 times slower | 19     | 30  |
| Weak card, 1920×1080      | 43     | 46  |

- The processor's work is the number of things, not pixels: everything that casts a shadow is drawn twice, which was 40 % of a frame. So the shadow map is the first thing to be saved on. After a cut it is drawn at once.
- One material with `alphaTest` among those that cast shadows made three check all 112 of them anew in every frame. The leaves use `maskNode` instead. That alone brought the first line of the table.
- The old rule took pixels first, gave up for good when that did not help, and did not count frames longer than 0.2 s. So it helped neither a slow processor nor a machine without a card.
- On a slow processor WebGL and WebGPU are equally fast (41 to 48 frames both).
- Before the first step the game draws nothing for ten frames and listens how fast the display is: saving battery, a laptop shows 30 frames whatever is drawn.

## Trade-offs

- Without a card the yard does not move even on the lightest step: a frame takes 1.7 s on the same Mac, and 0.7 s without any shadows. Only the words on the title help there.
- An old computer with four cores and a strong card gets the pictures of a phone as well.
- WebGL builds its shaders slower, so the first start on a phone takes longer.
- That memory was the reason on that phone is a guess. The numbers are from a Mac.
- In a tab that has lost the card once the picture stays light until the tab is closed.
