import { App } from "./engine/app.js";
import { comeBack, ease, webgl } from "./game/comeback.js";
import { startGame } from "./game/index.js";
import { studio } from "./studio/view.js";
import { tr } from "./lang/index.js";
import { count } from "./stats/index.js";
import { fullscreen } from "./ui/fullscreen.js";

let app;
async function main() {
  app = globalThis.APP = await App.open(document.getElementById("c"), ease, webgl);
  app.onLost = () => comeBack(app);
  const m = location.hash.match(/^#view-([a-z-]+)/);
  if (!m) return startGame(app);
  document.body.classList.add("studio");
  await studio(app, m[1].split("-"));
  app.start();
  globalThis.READY = true;
}

fullscreen(); // at once: the loading can be watched on the whole screen too
main().catch((e) => {
  console.error(e); // the statistics hear it as well
  if (app?.gone) return comeBack(app);
  count("failed");
  document.getElementById("title").querySelector(".hint").textContent = tr(
    "Не поднялось: {0}",
    e.message,
  );
});
