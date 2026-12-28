# ADR 0007 - A heavy run that obeys

Status: Active (2026-12-27, a click walks and turns take a second since 2026-12-28)

## Decision

Weight is shown in the step, the sound, the dust, the torso and the time a turn takes. The controls still obey: a short push, a short stop, no sliding past the click. Only a double-click run skids.

A click makes him walk and a double click makes him run. The speed alone does not turn one into the other.

## Why

Three versions were played. A slow walk looked like limping. Real momentum, with a long run-up, drifting corners and half a metre of slide, looked heavy and felt like fighting the controls. What the player wants is to feel strong, not to steer a cart.

Then a click made him jog at 4.3 m/s, and the gait was blended by speed. Half a run is neither: bent elbows went up to the chest and knees came up as if he waded. So the walk is its own movement, with a long low step.

At 3.3 m/s, with an about-face in under half a second and arms that kept up with the legs, he moved like a light man in a big suit. Now he walks at 2.3 m/s, which is under two steps a second, turns about in a second, looks where he is going before his chest and feet follow, and his arms come after his legs.

## Trade-offs

- Starts and stops are physically impossible for 280 kg. Nobody minds.
- The longest way across the yard takes about fifteen seconds at a walk. Who is in a hurry double-clicks.
- Without momentum he no longer drifts round corners, so the route has to be followed exactly; see [GS3](../spec/testing/scenarios/gs3-getting-there.md).
