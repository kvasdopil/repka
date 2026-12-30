# GS5 - Languages

Status: Active (2026-12-30)

Related documents:

- [Languages](../../domain/languages.md): The rules this proves. Read this when an assertion looks wrong.
- [Driving the game](../driving-the-game.md): The headless driver and its `en`, `uk` and `ask` flags. Read this first.

## Setup

- `npm run lint` passes. 1280×720, then 390×844 and 844×390 with `touch`, all with `en` and then with `uk`.
- A `MutationObserver` on `body` that collects every visible text with a Cyrillic letter in it, for `uk` with one of «ыэёъ», the switch aside.

## Action

0. With `ask`: the question, an answer, a reload. Then the same with `repka-lang` removed in a tab that is playing.
1. The title, then the yard with «Look around».
2. Every exercise and the finale, then everything in the yard that can be looked at.
3. The switch in the middle of a line; the next line; a reload; the switch back.
4. Every line in the dialogue panel; every shout, caption and weight on 390 pixels.
5. At normal speed, watch “And one!” on the first pull and “One more!!!” before the last squat with the log. Switch to Russian, then back, and try muting and unmuting during a set.

## Assertions

- The observer has collected nothing.
- The question shows three plates and nothing else to read. After the answer the main button has the focus. No reload brings the question back, and a tab that is playing never sees it.
- All languages have the same music and effects. Nobody has a voice except in the song of the disco. Large captions land with a short impact. Switching languages leaves the track playing. Mute silences everything and unmuting resumes the current mix.
- After the switch the line, the name, the goal, the plates and the sign are in the new language, and the reload keeps it.
- No plate covers a button. No line leaves its panel, no shout or caption leaves the screen.
- Pictures: the sign can be read, the logo is the right one on the title and on the end card.
