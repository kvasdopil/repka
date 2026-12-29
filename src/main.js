import { App } from "./engine/app.js";
import { studio } from "./studio/view.js";
import { startGame } from "./game/index.js";
import { tr } from "./lang/index.js";
import { count } from "./stats/index.js";

async function main() {
  const app = (globalThis.APP = await App.open(document.getElementById("c")));
  const m = location.hash.match(/^#view-([a-z-]+)/);
  if (!m) return startGame(app);
  document.body.classList.add("studio");
  await studio(app, m[1].split("-"));
  app.start();
  globalThis.READY = true;
}

main().catch((e) => {
  console.error(e); // the statistics hear it as well
  count("failed");
  document.getElementById("title").querySelector(".hint").textContent = tr(
    "Не поднялось: {0}",
    e.message,
  );
});
