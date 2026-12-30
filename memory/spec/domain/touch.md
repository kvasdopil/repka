# Touch

Status: Active (2026-12-27)

How the game is played with fingers, upright and sideways.

Related documents:

- [Exercises](exercises.md): What each mini-game asks for. Read this for the rules behind a gesture.
- [Movement](movement.md): How Ded answers an order. Read this before changing what a tap does.
- [GS4 Thumbs](../testing/scenarios/gs4-thumbs.md): The scenario that proves these rules. Read this after changing any of them.

## Gestures

| Gesture                    | Does                                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| tap                        | walk there, or use what is under the finger; its name shows for a second                                               |
| hold on the ground         | Ded walks after the finger and stops when it is lifted                                                                 |
| double tap                 | charge                                                                                                                 |
| «Осмотреться»              | hangs a plate on everything; a plate is a button. People and things outside the frame hang at the edge they are behind |
| tap anywhere in a dialogue | the next line                                                                                                          |

## Rules

- A finger never moves before it taps: whatever depends on touch is decided on `pointerdown`.
- Several fingers count at once. The one that went down last decides, and lifting another one changes nothing: in a balance the thumbs overlap.
- Taps and keys left over from an exercise do not turn the page for 0.7 s, a key held down turns one page only, and a choice ignores the first 0.3 s of its life.
- A button catches a finger over at least 44 px of height on a phone, even where its plate is drawn smaller: what hangs over the yard is small there, so that the yard is seen. Nothing that loses progress lies in the lower corners, where thumbs rest.
- Upright, the camera takes a wider lens. Anything that has to be tapped must be inside the frame at 390×844; plates for the barbell lie at Ded's feet there.
- Sideways, at 390 px of height, widgets and the dialogue shrink so that the lifter's body and the speaker's face stay visible.
- Nothing hides under a notch.
- Sound may start only when a finger leaves the glass; that is a rule of phone browsers.
