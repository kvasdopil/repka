// Boots the yard, shows the title and hands over to the story.
import { nape } from "../characters/nape.js";
import { texturesReady } from "../engine/textures.js";
import { materials } from "../kit/mats.js";
import { put } from "../lang/index.js";
import { story } from "../story/index.js";
import { $ } from "../ui/ui.js";
import { SPOT } from "../world/terrain.js";
import { buildWorld } from "../world/index.js";
import { Game } from "./game.js";
import { Nav } from "./nav.js";
import { restart, save } from "./save.js";
import { Sight } from "./sight.js";
import { warm } from "./warm.js";

const PEOPLE = [
  "ded",
  "babka",
  "vnuchka",
  "zhuchka",
  "koshka",
  "myshka",
  "krot",
  "repka",
  "gus",
  "kolobok",
];

/** The house and the barn: nobody walks through them, and no lens looks out from inside. */
const houses = (nav) =>
  nav.box(SPOT.izba.x, SPOT.izba.z, 3.4, 2.7, 0.32).box(SPOT.barn.x, SPOT.barn.z, 3.7, 2.8, -0.24);

/** What cannot be walked through, widened by half a grandfather. */
function solids(nav) {
  const S = SPOT;
  houses(nav)
    .circle(S.turnip.x, S.turnip.z, 1.15)
    .circle(S.stump.x, S.stump.z, 0.9)
    .circle(S.well.x, S.well.z + 1.4, 1.2)
    .circle(S.kennel.x + 0.9, S.kennel.z - 0.3, 1.3)
    .circle(S.sword.x, S.sword.z, 1.25)
    .circle(S.tape.x, S.tape.z, 1.5)
    .circle(S.bench.x + 1.1, S.bench.z + 0.6, 1.0)
    .box(S.press.x + 1.9, S.press.z - 0.3, 2.0, 1.3)
    .circle(7.6, -2.2, 1.2);
}

export async function startGame(app) {
  const L = app.cinema.look;
  L.fogDen = 0.0125;
  L.fogCol.setRGB(0.08, 0.088, 0.086);
  materials();
  const g = (globalThis.GAME = new Game(app)),
    total = PEOPLE.length + 3;
  let n = 0;
  const bump = () => {
    g.ui.progress(++n / total);
    return new Promise((r) => setTimeout(r, 0));
  };
  bump();
  g.W = await buildWorld(app.scene, app.sunDir);
  g.cam.sight = new Sight(app.scene);
  await bump();
  for (const name of PEOPLE) {
    await g.cast.load(name);
    await bump();
  }
  g.W.turnip.add(nape(g.cast.repka, g.W.leaves));
  await texturesReady();
  await bump();
  solids(g.nav);
  const walls = houses(new Nav());
  g.cam.walls = (x, z) => walls.shapes.some((f) => f(x, z));
  for (const o of g.W.loose) g.fx.addLoose(o);
  for (const a of PEOPLE) {
    const me = g.cast[a];
    if (a !== "ded")
      g.nav.dynamic(
        (x, z) =>
          me.group.visible &&
          Math.hypot(x - me.group.position.x, z - me.group.position.z) < 0.55 + me.scale * 0.55,
      );
  }
  app.onLighten = () => {
    g.W.grass.geometry.instanceCount = Math.floor(g.W.grass.geometry.instanceCount * 0.55);
    g.cam.aperture = 0;
    for (const name of PEOPLE) g.cast[name].thinCoat?.();
    app.scene.traverse((o) => {
      if (o.geometry?.attributes.st) o.castShadow = false;
    });
  };
  g.cam.target = g.ded;
  await warm(g, PEOPLE);
  app.start();
  $("mute").addEventListener("click", () => {
    put($("mute"), g.sound.toggle() ? "Звук: вкл" : "Звук: выкл");
  });
  let looking;
  $("look").addEventListener("click", () => {
    clearTimeout(looking);
    $("tools").classList.remove("open");
    g.input.reveal = !g.input.reveal;
    looking = setTimeout(
      () => {
        g.input.reveal = false;
      },
      g.input.touch ? 6000 : 2600, // with a finger the plates are buttons
    );
  });
  $("more").addEventListener("click", () => $("tools").classList.toggle("open"));
  addEventListener("pointerdown", (e) => {
    if (!e.target.closest?.("#tools")) $("tools").classList.remove("open");
  });
  // the second press is the real one: a workout is not thrown away by a stray thumb
  let sure = 0;
  const again = $("restart");
  again.addEventListener("click", () => {
    if (sure) return restart(g);
    put(again, "Точно? Всё сбросить");
    again.classList.add("sure");
    sure = setTimeout(() => {
      sure = 0;
      put(again, "Начать заново");
      again.classList.remove("sure");
    }, 3000);
  });
  addEventListener("pagehide", () => {
    if (g.mode === "play") save(g);
  });
  // after a reload there is no button to press, so any first touch wakes the sound up
  // (a phone counts it as a touch only when the finger leaves the glass)
  for (const e of ["pointerdown", "pointerup", "touchend", "keydown"])
    addEventListener(e, () => g.sound.unlock(), { capture: true });
  await story(g);
}
