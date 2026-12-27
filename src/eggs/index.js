// Easter eggs. Each module hides one thing in the yard and tells the game when it is found.
import { disco } from "./disco.js";
import { flex } from "./flex.js";
import { goose } from "./goose.js";
import { iron } from "./iron.js";
import { kolobok } from "./kolobok.js";
import { nature } from "./nature.js";

export function eggs(g) {
  g.eggTotal = 10;
  for (const f of [flex, iron, nature, goose, kolobok, disco]) f(g);
}
