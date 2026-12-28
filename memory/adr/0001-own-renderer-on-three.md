# ADR 0001 - Our own renderer on three.js, no game engine

Status: Active (2026-12-28)

## Decision

The game runs on plain three.js with its own grade, skin, hair and grass shaders. No game engine, no UI framework, no TypeScript. Which renderer of three it is, and which effects are three's: [ADR 0015](0015-the-webgpu-renderer.md).

## Why

- The look is the point: wet skin with lava veins, fur, haze, film grain. An engine would bring its own look and still need these shaders.
- The game is one yard and a dozen people. Physics, levels and an editor would be weight without use.
- One small script loads fast and can be read whole.

## Trade-offs

- Walking, path finding, the clock and the camera are ours to maintain.
- `three` is pinned (0.185.1): the light of our materials and the start-up lean on its insides. An upgrade means looking at every material again.
