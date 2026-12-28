# ADR 0013 - The posing and the swagger are recorded, the steps are not

Status: Active (2026-12-27, the walk since 2026-12-28)

## Decision

- Ded's posing routine comes from a recording of a real bodybuilder: subject 79, trial 94 of the CMU motion capture database. `tools/motion.py` turns it into our own poses ahead of time, and the game plays them with `src/engine/moves.js`.
- When Ded walks, his trunk, head and arms come from a recording too: the "giant" walk of Bandai-Namco-Research-Motiondataset-1, take 002. It is one lap, the mean of all of them, made alike on both sides so that it closes (`tools/giant.py`).
- Take 001, the same giant with his chest 16 degrees forward, is kept in `models/spare/ded-moves-hunched.bin.gz`. The build does not pack it. To switch, put it in place of `models/ded-moves.bin.gz`.
- His feet, his height above the ground, the run and the exercises stay written by hand.

## Why

- A pose written by hand holds still. The recording has what is hard to invent: the weight going over to one leg, the pause before the arm comes up, the way out of a pose.
- Recorded walks and runs were tried on Ded as well (a heavyset man from 100STYLE). They looked worse: a man runs that way at 1.6 m/s, Ded at 4.3, so he waddled with hanging arms and his feet slid more than in the run we had.
- With the walk separate from the run ([ADR 0007](0007-a-heavy-run-that-obeys.md)) the recording fits, as long as the feet do not come from it: the man makes 1 m/s, Ded 2.3. Only the phase of the step ties the two together, so the soles still stand where they are put.
- The three walks were compared on Ded side by side. CMU's muscular, heavyset man (subject 17, trial 8) keeps his fists at his belt and hardly swings; the hunched giant bows forward and has to straighten up at every stop. The upright one shows the most weight and stops calmly.
- Converting ahead of time keeps the game free of a second skeleton and of a format reader. The packed file is 10 KB.

## Trade-offs

- The knee of a straight leg has no direction in a recording, only noise, and noise turned his thighs inside out. The tool lets the toes decide there.
- Ded's shoulders are twice as wide as the man's, so arms are carried over as directions and pushed outwards. Fists do not land exactly where his did; a movement that has to touch something needs its contact set by hand.
- The result belongs to one body. After Ded's skeleton changes, run the tool again.
- The giant is CC BY-NC 4.0: a credit, and no commercial use, as with Ded's body from Tripo. To sell the game, both have to go; CMU's man could take over the walk.
- CMU lets anyone use the data, commercially too, but not sell it as data, and asks for a credit. It is in the README. Libraries that forbid passing the files on (Mixamo among them) do not fit a public repository.
