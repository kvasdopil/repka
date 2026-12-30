# Languages

Status: Active (2026-12-30)

The game speaks Ukrainian, Russian and English. What the player sees of that, and what a good line is in each.

Related documents:

- [Voice](voice.md): Who talks how. Read this first: it holds for every language.
- [ADR 0010](../../adr/0010-russian-lines-are-the-keys.md): Why the code keeps Russian lines. Read this before adding a line or another language.

## The first visit

- The title shows the poster and three plates, «Українська», «Русский», «English», in this order, each in its own language. Nothing else that has to be read stands there; the game loads behind it, with its gauge.
- The first language of the browser that the game speaks has the focus, so Enter takes it. Belarusian and Kazakh count as Russian here.
- The answer is remembered and the question never comes back. `?lang=uk`, `?lang=ru` or `?lang=en` in a link is an answer too.
- A tab that was already playing goes back to the yard after a reload and is not asked.

## The switch

- On the title in the top right corner, where somebody who cannot read the page still finds it, and in the [menu](menu.md): a button for each of the other languages, with its name in that language.
- It works at once and everywhere, in the middle of a line too: speech, plates, goal, bag, the sign by the hut, the logo, the end card, the title of the tab. Shouts and toasts already on the screen are left to fade.
- The choice is remembered in `localStorage["repka-lang"]`, apart from the save, so starting over keeps it.
- A save is the same in every language.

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

## Ukrainian lines

- **Closer to the Russian than the English is,** because most jokes survive. Where a saying has its own Ukrainian one, that one is said: «При Рюриковичах» is «За царя Панька», and the answer plays on the rest of it, “when the earth was thin”.
- **The tales speak their own formulas:** «Тягнуть-потягнуть — витягти не можуть», «Я від баби втік, я від діда втік», «По щучому велінню», «мишка-шкряботушка». Дід, Баба, Онучка, Жучка, Кішка, Мишка.
- **A home of its own:** хата, комора, криниця, глечик, гичка (the greens of a root). The greens that everybody pulled are an «оселедець».
- **What lifters say, without Russian in Ukrainian letters.** «Качок», «млинці» and «дрищ» are slang and stay; «подход» or «отжимання» are mistakes.

  | Russian         | Ukrainian                | Not             |
  | --------------- | ------------------------ | --------------- |
  | подход          | підхід                   | подход          |
  | повтор          | повторення               | повторєніє      |
  | отжимания       | віджимання               | отжимання       |
  | присед          | присід                   | присєд          |
  | становая        | станова                  | мертва тяга     |
  | блины           | млинці                   | блини           |
  | широчайшие      | найширші                 | широчайші       |
  | до отказа       | до відмови               | до отказу       |
  | нагрузка        | навантаження             | нагрузка        |
  | без рывков      | без ривків               | без ривок       |
  | лопатки вместе  | лопатки звести           | лопатки разом   |
  | засчитано, мимо | зараховано, не рахується | засчитано, мимо |
  | долби           | гати                     | довби           |

- The end card says «Народна казка»: the tale is a Ukrainian one as well.
- An apostrophe is ’, and a goose says «Ґа».
