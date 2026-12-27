# ADR 0001 - Our own renderer on three.js, no game engine

Status: Active (2026-12-27)

## Decision

The game runs on plain three.js with its own HDR post chain, skin, hair and grass shaders. No game engine, no UI framework, no TypeScript.

## Why

- The look is the point: wet skin with lava veins, fur, haze, film grain. An engine would bring its own look and still need these shaders.
- The game is one yard and a dozen people. Physics, levels and an editor would be weight without use.
- One small script loads fast and can be read whole.

## Trade-offs

- Walking, path finding, the clock and the camera are ours to maintain.
- `three` is pinned (0.185.1): the materials patch its shader chunks. An upgrade means looking at every material again.
