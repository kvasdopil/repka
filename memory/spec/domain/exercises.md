# Exercises

Status: Active (2026-12-30)

Five exercises, each a ladder from ordinary to absurd, built from five mini-games in `src/exercises/minigames.js`.

Related documents:

- [ADR 0006](../../adr/0006-nobody-loses.md): Why slips make the hold easier. Read this before changing difficulty.
- [Look and feel](look-and-feel.md): Levels of hell. Read this before adding a step.

## Ladders

| Exercise      | Steps                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Barbell       | load the plates by hand → tear it off the ground → press → one hand → the splits on two benches                                |
| Squat         | a yoke → a log → stand up with the hut on the shoulders → pistol squat on tiptoe → toss the hut and catch it                   |
| Push-ups      | own weight → with a kennel, its dog and her kettlebell on the back → with a clap → on one little finger → push the planet away |
| Pull-ups      | own weight → with Кошка → one hand → by the beard → pull the tree down                                                         |
| Arm wrestling | the first match is lost by the script; in the rematch the cheese decides the last three per cent                               |

## Mini-games

- **mash:** hammer the button. The weight slips back, but slower than two taps a second, and stops slipping after ten seconds. The six pulls at the turnip use it too ([the tale](tale.md)).
- **timing:** tap when the hand crosses the glowing arc. The arc narrows with every hit; a miss puts it out for 0.7 s ([the price of a miss](#the-price-of-a-miss)). The relay of [the finale](tale.md) is six of these with one hit each, and the gauge counts them as one row.
- **reps:** hold to push up, release to breathe. Bodyweight push-ups and pull-ups show the rep count on screen. A three-rep weighted set gets «Ещё!!!» (“One more!!!”) after the second rep.
- **picking:** click things in the yard until the set is complete.
- **balance:** hold left or right to keep the fist in the zone.

Every one works with a mouse or one thumb, all but picking with the keyboard too, and each calls `g.rep()` when done, which is what [saving](saving.md) counts.

## The price of a miss

Only for **timing**. The arc goes cold and grey for 0.7 s, taps do nothing meanwhile, and the line under the ring says why. It comes back 0.05 rad wider, so that nobody is stuck. A tap in the first 0.35 s of a set or after a hit is ignored: it is left over from hammering or a nervous second one, not a miss.

Target, measured on modelled players against `minigames.js`: the press with its four hits takes 4–7 s for whoever aims (60–110 ms off), 11 s for a clumsy hand (180 ms off) and 14 s for whoever hammers with eyes shut. Without the price hammering took 5 s and was the best way to play. A slower hand instead of a wider arc was tried: fewer misses, but nobody got through sooner.

## What he lifts stays outside his head

The log lies on the upper back, behind the skull, and leans with the chest; the hands hold it from below. In the pull-ups he hangs a little behind the bar, so it passes in front of his face and beard, and when he pulls the tree down he stands behind the bar, because it only moves up and down. His body trembles and comes late, so a gap that is right in the pose (`squat`, `hang` and `pulldown` in `src/game/poses.js`) has to be looked at in motion too.

## The grip of the arm wrestlers

Мышка's hand lies in Ded's, palm to palm, in every frame from the first push to the end of the throw. His arm is heavy, trembles and comes late, so hers does not aim at the same point: it takes its place from where his fist really is (`last` in `src/characters/actor.js`). Ded goes down on a knee for it, because standing he cannot reach down to her.

## Balance

The physics are in `src/exercises/sway.js`; each exercise sets `time`, `zone` and `wild`.

- The beam shows the whole safe zone with bright edges from the first frame, and progress fills it from the centre.
- Progress is counted only inside the zone. A slip costs 4 % and Ded catches himself, but the way back into the zone is the player's.
- Every slip makes the rest of the hold calmer, up to six of them.
- Doing nothing never completes a hold.

Target, measured on a modelled player (reaction 0.3 s, imprecise): 5–7 s for a hold that needs 4.5–5.3 s in the zone; a slow, heavy-handed player (0.42 s) gets there in 11–16 s with two or three slips. Two versions were rejected by play: one where that slow player never finished, and one where the ordinary player was never outside the zone.
