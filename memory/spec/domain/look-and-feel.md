# Look and feel

Status: Active (2026-12-27)

What "hellish brutality" means here.

Related documents:

- [ADR 0001](../../adr/0001-own-renderer-on-three.md): Why the picture is made by our own post chain. Read this before reaching for an engine.
- [ADR 0004](../../adr/0004-pictures-from-prompts.md): The shared style prompt. Read this before generating a picture.

## Bodies

- Everybody is hypertrophied past reason, animals included, and feels heavy: feet leave marks and dust, landings shake the camera, muscles lag behind.
- Everything that is not gym iron looks too small next to them: doors, benches, wells, cups.
- Ded grows. Each finished exercise makes him slightly larger and more pumped.

## Eyes and hell

- In everyday life the eyes are normal. They burn only while someone trains or strains.
- An exercise raises hell in levels from 0 to 5 (`Stage.hell`): fire in the eyes, lava in the veins, red sky, louder music. The last step of an exercise is the highest level, and hell goes back to 0 at the end.

## Picture

- Low golden light from behind, dusty haze, deep warm shadows, crimson and ochre.
- Shouts are huge forged letters across the screen. They never cover the control the player needs next.

## Interface

- Every control is forged iron, scorched oak or oxblood leather with rivets. No default browser look, no flat buttons.
- The pointer is a fist or a hand that says what a click will do.
- Everything fits a phone at 390 px wide.

## Sound

- The yard, the pull and the workout share a 76 BPM blues guitar and hip-hop pulse. The secret disco has its own faster beat. Raising the heat within a workout keeps the music in time.
- Both languages use the same instrumental music and effects. Dialogue and shouts are text only. There are no voices, grunts or simulated speech.
- A short impact marks a large caption. A miss sounds like a skid. Rep counts use the movement sound alone. Fast taps leave space for the beat.
- [ADR 0012](../../adr/0012-recorded-audio.md) explains how to add a recording and keep the game playable from disk.

## Comfort

- With `prefers-reduced-motion`, shaking and flashes are weaker (`src/engine/calm.js`). New effects go through the same switch.
- Slow machines get fewer pixels first, then cheaper shadows, grass and hair (`App.lighten`).
- No sound comes from a hidden tab, and the mix never clips.
