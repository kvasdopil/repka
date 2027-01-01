# GS6 - Menu

Status: Active (2027-01-01)

Related documents:

- [Menu](../../domain/menu.md): The rules this proves. Read this when an assertion looks wrong.
- [GS2 Reload](gs2-reload.md): Starting over. Read this for the button that forgets the tale.

## Setup

- S1 at 1280×720, then 390×844 and 844×390 with `touch`. Keys and clicks are real ones, sent by the browser.

## Action

1. Escape on the title, and again on the end card.
2. In the yard: Escape twice, then `#more` and `#resume-yard`, then Space.
3. In the menu: `#mute` twice, the language twice, `#restart` once, then close and open again.
4. Turn the phone while the menu is open.
5. `#mute` once and reload; `#mute` again and reload.
6. Space held down for two seconds while somebody is talking, and Space hammered eight times a second through the end of the arm wrestling.
7. On a phone, «Осмотреться» with four things in the bag and the longest goal, at 320×568 too.
8. While somebody is talking: Escape, Space on the button that has the focus; `#pause`, Enter; the language and the sound in between.
9. In a set, with a touch screen: `#pause`, six taps on the menu beside its buttons, back. In a balance the same with another finger while a thumb is down.
10. In the disco: `#pause` for three seconds, Escape, Escape.
11. Hide the page in the yard, in a conversation and in a set.
12. The last three errands and the finale from their seeds, with the menu opened and closed once a second.
13. «Осмотреться» for every `quest`, before and after its thing is asked for and once it is in the bag; once with an empty `repka-eggs` and once with all ten.
14. `#full` on the title while it loads, Escape, `#full` again, then on into the yard: Escape twice, the menu, `#full-yard` twice, the language, Escape held for two seconds. The same with `navigator.keyboard` deleted, as in Safari and Firefox. Escape on the end card.

## Assertions

- Step 1 opens nothing.
- `APP.t` does not change while the menu is open and goes on after it. In a scene `GAME.sound.time` does not either, and a touch does not wake the sound. Space does not open the menu again.
- In step 8 the line on the screen is the same one before and after; the next Space turns the page. In step 9 `--full` of `#mfill` stays as it was. In step 10 the first Escape shuts the menu and the second one ends the show.
- In step 11 only the set has the menu open. Step 12 comes to the same end as without it.
- The number of eggs is under `#restart`, in the language of the moment, and is not there before the first egg.
- `GAME.sound.volume` is 0 and then not 0. `#restart` has taken its question back.
- The sound stays off after the first reload, and the button says so; it is on after the second.
- Held, Space turns one page. Hammered, it does not turn one within 0.7 s of the last set.
- In step 13 exactly one plate is `.goal`, it is on the screen, and it is what the goal line names. An egg is «?» or has its name.
- In step 14 `document.fullscreenElement` is the page after every press that fills, and nothing after every one that leaves; `aria-pressed` of `#full` and the words on `#full-yard` agree with it. In the yard Escape opens and shuts the menu and the screen stays full; held, it leaves. Without `navigator.keyboard` the first Escape leaves and opens nothing, the second one opens the menu. An open menu stays open, and on top, through all of it.
- Pictures: every button is inside the screen on one line, and the yard is still there behind the menu after the turn. `#pause` covers no caption, from 320 px on. On a phone the buttons, the bag, the medals and the plates do not cover each other.
