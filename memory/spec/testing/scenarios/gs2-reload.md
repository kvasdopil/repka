# GS2 - Reload

Status: Active (2026-12-30)

Related documents:

- [Saving](../../domain/saving.md): The rules this proves. Read this when an assertion looks wrong.

## In the yard

1. S1; send Ded somewhere; reload.
2. No title, same goal, Ded stands where he was.
3. With `quest` at `myshka` the yard opens at dusk with the torches burning.
4. With all six in the chain the loaded barbell lies by the hut and the empty one is gone, the hut stands askew and the stump is flat.
5. A record without `time` opens as well.

## In an exercise

1. S2; use `babka`; when `GAME.at.reps` is 4, reload.
2. The splits come next, `GAME.at` is `{ id: "babka", reps: 4 }`, speed is 1 and the autopilot is off.
3. Finish: `quest` is `vnuchka`, testosterone 1 700.
4. The same from S3 with `koshka` at 2, and from S4 with `turnip` at 2, at 5 (in the middle of the relay), at 9 and 11 (between the rounds of the battle), at 13 (the tower stands) and at 14 (nothing left but lines), which must reach the credits.
5. S4 with `quest` at `myshka`, `cheeseAsked` set, cheese in the bag and Мышка not in the chain; use `myshka` and reload when `GAME.at.id` has become `turnip`: the sixth pull comes next, with six in the chain and no arm wrestling.
6. A record `at` `{ id: "myshka", reps: 3 }`, from when the sixth pull was still a part of her scene, leads to the sixth pull as well.

7. `babka` at 4, `koshka` at 2 and `turnip` at 9 and 14 once more with 30 frames a second, one of them with 10: let `requestAnimationFrame` through only so often. The set comes next every time; at 10 frames the 14th takes 40 s.
8. Set `GAME.startedAt` back by 25 minutes before S4 is stored, then reload at 14: the credits say 25 minutes.

## Starting over

1. Open the menu with `#more` and press `#restart` once: it asks, and takes the question back after three seconds or when the menu is closed.
2. Press it twice: the tale opens from its first line and storage holds no record.

## Eggs

1. S1; `await GAME.egg("goose", "глупый гусь с умной программой")`; `repka-eggs` holds it at once, and the menu says 1 of 10.
2. Start over: the menu still says 1 of 10. The same egg again says «Повторный подход», and it stays 1; another one says 2 of 10.
3. S4 to the credits: `repka-1` is gone, `repka-eggs` is not, the rank counts all of them, and «Ещё подход» opens a new tale with the same number.
4. A save with `eggs` and no `repka-eggs`, then «Начать сначала» on the title: the eggs are in the collection.

## A lost graphics card

1. With `webgl touch`: S1; `APP.renderer.getContext().getExtension("WEBGL_lose_context").loseContext()`. The page loads again by itself, no title, Ded stands where he was, `APP.ease` is 2.
2. The same once more: the title says «Видеокарта не взяла вес», and «Продолжить подход» leads back to the yard.
3. From S2 in the middle of `babka`: the same set comes next.
