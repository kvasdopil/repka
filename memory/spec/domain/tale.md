# The tale

Status: Active (2026-12-30)

The order of the quest. `g.flags.quest` names the person Ded needs next.

Related documents:

- [Exercises](exercises.md): What happens inside each exercise. Read this for the steps.
- [Voice](voice.md): How the lines are written. Read this before adding or changing one.
- [Camera](camera.md): How the scenes are filmed. Read this before cutting one differently.
- [Saving](saving.md): How progress is kept between scenes. Read this before adding a flag.

## Order

| `quest`   | Who                                                      | Errand first                                      | Exercise      | Testosterone after |
| --------- | -------------------------------------------------------- | ------------------------------------------------- | ------------- | ------------------ |
| not set   | the turnip                                               | none: Ded pulls alone and fails                   | none          | 300                |
| `babka`   | Бабка, by the hut                                        | none                                              | barbell       | 1 700              |
| `vnuchka` | Внучка, by the barn                                      | bring chalk from the stone                        | squat         | 3 300              |
| `zhuchka` | Жучка, by the kennel                                     | bring the bone from the bed                       | push-ups      | 5 000              |
| `koshka`  | Кошка, under the crooked tree                            | bring cream from the porch                        | pull-ups      | 6 800              |
| `myshka`  | Мышка, in the grass by the stump                         | lose to her once, then bring cheese from the barn | arm wrestling | 9 000              |
| `final`   | nobody: it follows by itself, or the turnip after a walk | none                                              | the finale    | 9 000              |

## Rules

- The first time Ded has business with somebody, that person makes an entrance before the first line, with a name and a title in iron letters.
- After an exercise the person joins the chain and the player pulls: a `mash` that takes two taps more with every new pair of hands (`Chain.haul`). The turnip comes up a little, the count is shouted at the top («И раз!» for Ded alone, «И шесть!» with Мышка), and it slips back in the words of the tale ("дедка за репку…").
- **The last fork.** After the rematch Мышка asks whether Ded still has business in the yard, because from the sixth pull on there is no way back to it. «Идём» runs on into the finale. «Сперва обойду двор» puts her in the chain and gives the yard back; the finale then waits for a click on the turnip. It is the only answer in the game that changes more than words.
- The sixth pull is the first beat of the finale. Мышка joins, the six of them take hold and pull, and the next shot is Крот: whoever said «Идём» does not go to the turnip again. Clicking it with `quest` at `final` starts the same finale.
- Whoever is asked too early says so and points at the right person; whoever has already joined has small talk.
- An errand item can be seen before it is needed, but Ded takes it only after he was asked for it.
- The hour follows `quest` (`QUEST` in `src/world/daytime.js`): Дед pulls alone in the morning, Бабка comes before noon, Внучка at noon, Жучка in the afternoon, Кошка in the evening, Мышка at dusk, and the finale is at night. It moves on slowly while the family pulls. A visit that is picked up again opens at its own hour.
- The goal line always names the next step and where to find it.

## The finale

1. **The sixth pull**, «И шесть!». It moves and stops: somebody is holding it from below.
2. **Крот**, who holds it by the tip of the root with two claws and drinks tea. The root is in the ring of those claws in every shot and goes where his hand goes. He sets the terms.
3. **The relay.** The refrain is played backwards, from Мышка to Дед: a close-up, one hit and a flame for each, and the strength runs on to the next one.
4. **Крот against the family**, a tug of war. He loses his ceiling and shouts about his tea.
5. **The exit.** The grip slips, silence, then the bed swells, cracks and bursts, and the family is thrown over the yard. What they had been pulling all day is the hair of a giant who sat in the ground with his back to them: first the nape comes out, in the next shot two eyes look over the edge, then two fists come down on it. The turnip hauls itself out, astride the hole, twice as tall as the hut, and roars the roof off the barn.
6. **The proposal.** Дед, Крот, the turnip and Бабка say what they think of it. The answer of the player changes words only.
7. **The battle of poses.** The turnip does not take just anybody on stage, so there is a qualifier. Крот is the judge, because he is equally offended by both sides. Whoever comes out shows an exercise of their own, and the turnip answers with the same at its own size:
   - Бабка presses pancakes with one arm; the turnip curls her hut, dough and all. 1 : 1.
   - Внучка squats with Жучка over her head; the turnip squats, and everybody leaves the ground. 2 : 2.
   - The turnip cannot see who is third and steps on Мышка, who holds the boot and throws it off with the turnip attached. 3 : 2.
   - All six stand on each other in the order of the refrain. Дед has Бабка by the ankles while he gets up with them and holds them, and lets go only when they all flex at once. For the first time the turnip has to look up to somebody. A draw, and it takes them all.
8. **The photograph**, with the turnip behind and Крот at the side. Everybody shows two poses of their own, each changing at a moment of their own a little after the beat and never the whole row at once, the turnip and Мышка as archers who aim opposite ways, and then they all bow over their fists, almost together. The line waits for that bow. Then the camera leaves, and the credits show the rank by eggs found.

- Nobody is hurt and nobody loses: whoever was thrown gets up for the talk.
- The finale has fourteen mini-games: the sixth pull, six in the relay, the tug of war, and six in the battle, one for each of the first three rounds and three for the tower. After the last of them there is nothing left to press but lines.
