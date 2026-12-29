# Camera

Status: Active (2026-12-29)

What the lens does in the yard, in a conversation and in a scene.

Related documents:

- [Look and feel](look-and-feel.md): Light, shouts and what a phone needs. Read this before composing a shot.
- [The tale](tale.md): What happens in the finale. Read this before cutting it differently.
- [Movement](movement.md): How Ded crosses the yard. Read this before changing the shake of a step.

## In the yard

It follows Ded, looks slightly ahead of him, and shakes with weight. A step is one soft dip of a few millimetres, under a centimetre at a run, and never swings back: a bigger one that rang on was annoying within a minute of walking. When he takes something, there is a short close-up of the thing.

At the left fence, from x = -15.2 to -17.2, the lens sits down and turns past Ded to the sun (`src/game/sunward.js`). Nowhere else in the yard is the sun in the frame. On every screen it has to be clear of the goal, and nobody may stand in front of Ded.

## Every shot

- A shot is composed for its end, where the player reads it. `from` says how the lens gets there (`src/game/travel.js`), so a move can be changed without spoiling the frame.
- Nothing stands in front of a face: not a person, not a house, not a kettlebell (`src/game/sight.js`). This holds for the end of the move and for its beginning. When the front is blocked, the lens first tries from closer by; the back of a head is the last choice.
- The lens stays above the ground, also on its way.
- The operator is never in slow motion. While time stands still, the lens goes round a statue.
- A blow makes the lens jump closer and swing back. A mini-game leans it in with whoever strains, as far as the gauge is full.
- A tilted horizon means that something is wrong or too heavy: hell in an exercise, the tower that leans. Ordinary talk is level.

## Conversations

Nobody writes shots for lines: `src/game/talk.js` picks one by what the line does. A scene that has a picture of its own sets `g.closeups = false` and keeps its shot; exercises do so for most of their lines.

| Line                              | Shot                                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| the first one                     | both in profile, to see where they are                                                  |
| 16 letters or fewer               | the eyes, at once                                                                       |
| a question with answers to choose | over the shoulder of whoever has to answer                                              |
| longer than 75 letters            | from below, and the lens walks around while the person talks                            |
| again the same person             | closer than before                                                                      |
| any other                         | the face and the view over a shoulder take turns, and now and then both are shown again |

- The lens stays on one side of the two, so that they always look at each other.
- Колобок is all face, so the lens stays further from him (`face` in `src/characters/looks.js`).
- A listener much larger than the speaker is a wall, not a shoulder: then the speaker is seen from below.
- Some people read slowly, so a shot must hold for as long as somebody looks at it: nobody of the two flexes while they talk, and the lens moves with the shoulder it looks past.
- The Russian line decides, so both languages are cut alike.

## Entrances

Each of the five in the yard gets one the first time Ded comes on business: from the boots up to the face, then the name in iron letters and a title above, as an announcer would say it (`src/story/present.js`). It is shown once (`g.flags.met`). Крот has the letters only, because his lair is an entrance already.

## The chain

While the refrain is read, the lens goes along with it, from the last one to the turnip, ahead of them and above their eyes. They stand close, so from the side and at the height of a belt there would be only backs. At the count it looks up out of the bed, and it leaves them upwards when they fail.

## The finale

- The sixth pull starts like the five before it, but the eyes light up one after another as the lens passes them. Then Ded and Мышка each get a face for a line.
- Every person of the relay has an angle of their own. The six rounds must not look like one round played six times.
- When the turnip is held from below, the yard runs away behind Ded while he stays the same size. This is done once more, on the eyes of the turnip, and nowhere else.
- To the lair the lens falls down along the root.
- The turnip gets one close-up before the battle, on its longest line. In the shots from the ground nobody can see that its mouth talks.
- The battle is cut like a duel: eyes, eyes, then both from far away.
- During the photograph the lens goes along the row and cuts to everybody on the common bow.

## The disco

It is cut like a music video (`src/eggs/clip.js`): the lens never rests, and every cut falls on a bar of the track. The opening is calmer, with a cut in every eight beats or sixteen: from the boombox to the goose in one take, along the first row while the others join, Ded from below, and down with all of them when they sit. There the lens stays for two beats, so that one sees them jump. The take begins at the cassette. The lens backs away in a straight line through the handle of the kettlebell on the stump, so that the boombox stays in sight, and past the shoulder of the goose. It goes by the beat of the song and not by the clock, or a slow phone would come too late for the lamp. A crane comes down on the crowd, and for the rest of the chorus there are passes of eight beats. Whoever the song calls by name gets a punch at the face (`CALL`), from the right and from the left in turn, and a pass along the crowd ends the roll call. Then the lens goes from one dancer to the next. Each has a pass of his own (`SOLO`): the feet and then all of him, a step nearer on every beat, half way round, from above, from between the blades of grass. At some moment of it he is seen whole, and no two in a row are alike. The ring gets a pass through the grass and a look from above. The name of the show stands under the crane and under the last picture of the family. The very last shot is the boombox again, as at the start.

## Less motion

With `prefers-reduced-motion` only the last quarter of each move is left, and the flight from the boombox is a cut. There is no tilt, no jump at a blow and no orbit, shaking is about a third, and shouts stand still but stay on the screen as long as for everybody.
