# GS6 - Menu

Status: Active (2026-12-29)

Related documents:

- [Menu](../../domain/menu.md): The rules this proves. Read this when an assertion looks wrong.
- [GS2 Reload](gs2-reload.md): Starting over. Read this for the button that forgets everything.

## Setup

- S1 at 1280×720, then 390×844 and 844×390 with `touch`. Keys and clicks are real ones, sent by the browser.

## Action

1. Escape on the title, and again while somebody is talking.
2. In the yard: Escape twice, then `#more` and `#resume-yard`, then Space.
3. In the menu: `#mute` twice, the language twice, `#restart` once, then close and open again.
4. Turn the phone while the menu is open.
5. On a phone, «Осмотреться» with four things in the bag and the longest goal, at 320×568 too.

## Assertions

- Step 1 opens nothing.
- `APP.t` does not change while the menu is open and goes on after it. Space does not open it again.
- `GAME.sound.volume` is 0 and then not 0. `#restart` has taken its question back.
- Pictures: every button is inside the screen on one line, and the yard is still there behind the menu after the turn. On a phone the buttons, the bag, the medals and the plates do not cover each other.
