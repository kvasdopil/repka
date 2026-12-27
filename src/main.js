import { App } from "./engine/app.js";
import { studio } from "./studio/view.js";
import { startGame } from "./game/index.js";
import { tr } from "./lang/index.js";

const app = (globalThis.APP = new App(document.getElementById("c")));
const m = location.hash.match(/^#view-([a-z-]+)/);
if (m) {
  document.body.classList.add("studio");
  studio(app, m[1].split("-")).then(() => {
    app.start();
    globalThis.READY = true;
  });
} else
  startGame(app).catch((e) => {
    console.error(e);
    document.getElementById("title").querySelector(".hint").textContent = tr(
      "Не поднялось: {0}",
      e.message,
    );
  });
