# Languages

Status: Active (2026-12-29)

The game speaks Russian and English. What the player sees of that, and what good English is here.

Related documents:

- [Voice](voice.md): Who talks how. Read this first: it holds for both languages.
- [ADR 0010](../../adr/0010-russian-lines-are-the-keys.md): Why the code keeps Russian lines. Read this before adding a line or a third language.

## The switch

- On the title in the top right corner, where somebody who cannot read the page still finds it, and in the [menu](menu.md). It carries the name of the other language, in that language.
- It works at once and everywhere, in the middle of a line too: speech, plates, goal, bag, the sign by the hut, the logo, the end card, the title of the tab. Shouts and toasts already on the screen are left to fade.
- The choice is remembered in `localStorage["repka-lang"]`, apart from the save, so starting over keeps it.
- First visit: Russian if the browser lists Russian, Ukrainian, Belarusian or Kazakh, otherwise English. `?lang=en` or `?lang=ru` in a link wins and is remembered.
- A save is the same in both languages.

## English lines

- **Retold, not translated.** If the pun dies, another one takes its place, with the same facts and about the same length.
- **A shout is a training partner's.** Two or three words that are really yelled in a gym (“Fight it!”, “No rep!”), rude rather than polite. In a dialogue the brutality is deadpan: no “bro”, no swearing beyond “arse to grass”.
- **What lifters say.** Check a term against how it is used in a gym, not in a dictionary:

  | Russian           | English                                           | Not              |
  | ----------------- | ------------------------------------------------- | ---------------- |
  | база              | compounds, squats; "a base" only as what is built | the basics       |
  | натуральный       | natty                                             | natural          |
  | сушка, на сушке   | a cut                                             | drying           |
  | на массе          | bulking                                           | on mass          |
  | до отказа, рухнет | to failure                                        | until it falls   |
  | статика           | isometrics                                        | statics          |
  | прогрессия        | progressive overload                              | progression      |
  | без раскачки      | strict, no kipping                                | without swinging |
  | без рывков        | no hitching (a pull)                              | without jerks    |
  | подстраховать     | to spot                                           | to insure        |
  | блины             | plates; "pancakes" where they are Grandma's       | discs            |
  | засчитано         | three white lights                                | counted          |
  | дрыщ              | hardgainer                                        | skinny           |
  | овощ не идёт      | stapled to the floor, won't break the floor       | doesn't go       |
  | мимо              | no rep                                            | missed           |
  | до земли          | arse to grass                                     | to the ground    |
  | кор               | brace                                             | core             |

- **Nobody needs the tale.** Ilya, Ryaba, the pike and the bun explain themselves in the joke, because an English reader has not met them.
- British spelling, kilograms.
- 160 characters at most, so that a line fits the dialogue panel on a phone.
