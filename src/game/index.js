// Boots the yard, shows the title and hands over to the story.
import { nape } from "../characters/nape.js";
import { onPicture, texturesReady } from "../engine/textures.js";
import { materials } from "../kit/mats.js";
import { put } from "../lang/index.js";
import { count } from "../stats/index.js";
import { story } from "../story/index.js";
import { $ } from "../ui/ui.js";
import { SPOT } from "../world/terrain.js";
import { Daytime, HOURS } from "../world/daytime.js";
import { buildWorld } from "../world/index.js";
import { Game } from "./game.js";
import { remember } from "./comeback.js";
import { menu } from "./menu.js";
import { Nav } from "./nav.js";
import { save } from "./save.js";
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

/** Ms for which «Осмотреться» lasts: the plates are buttons, and one has to find the right one. */
const LOOK = 6000;

/** What part of the wait it is to unpack the yard and the people; the rest is shaders. */
const UNPACK = 0.2;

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
    .circle(S.kennel.x + 0.9, S.kennel.z - 0.3, 1.45)
    .circle(S.sword.x, S.sword.z, 1.25)
    .circle(S.bench.x + 1.1, S.bench.z + 0.6, 1.0)
    .box(S.press.x + 1.9, S.press.z - 0.3, 2.0, 1.3)
    .circle(7.6, -2.2, 1.2);
}

export async function startGame(app) {
  const L = app.cinema.look;
  L.fogDen = 0.006;
  L.fogCol.setRGB(0.05, 0.085, 0.115);
  materials();
  onPicture((t) => app.renderer.initTexture(t));
  const g = (globalThis.GAME = new Game(app)),
    total = PEOPLE.length + 3;
  let n = 0;
  const bump = () => {
    g.ui.progress((++n / total) * UNPACK);
    return new Promise((r) => setTimeout(r, 0));
  };
  bump();
  g.W = await buildWorld(app.scene, app.sunDir);
  g.day = new Daytime(g);
  g.tick.add((dt, t) => g.day.update(dt, t));
  g.cam.sight = new Sight(app.scene);
  await bump();
  for (const name of PEOPLE) {
    await g.cast.load(name);
    await bump();
  }
  g.W.turnip.add(nape(g.cast.repka, g.W.leaves));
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
  const blades = g.W.grass.geometry.instanceCount;
  app.onLook = ({ grass, fur, blur, locks }) => {
    g.W.grass.geometry.instanceCount = Math.floor(blades * grass);
    if (!fur) for (const name of PEOPLE) g.cast[name].thinCoat();
    g.cam.blur = blur;
    if (!locks)
      app.scene.traverse((o) => {
        if (o.geometry?.attributes.st) o.castShadow = false;
      });
    if (!blur && app.ease < 2) remember();
  };
  g.cam.target = g.ded;
  app.onLook(app.pace.look);
  // not even the lightest picture moves then, and it is nearly always a switch in the browser
  if (app.cardless)
    put(
      $("title").querySelector(".hint"),
      "Видеокарта прогуляла тренировку: браузер рисует без неё. Включи в его настройках аппаратное ускорение.",
    );
  // the bodies come first and the pictures after them: a shader does not ask what is painted on a picture, so both go on together
  await warm(g, PEOPLE, (k) => g.ui.progress(UNPACK + k * (1 - UNPACK)));
  await texturesReady();
  const hour = new URLSearchParams(location.search).get("time");
  if (hour in HOURS) g.day.pin(hour);
  app.start();
  if (app.ease > 1) count("picture-back");
  let looking;
  $("look").addEventListener("click", () => {
    clearTimeout(looking);
    g.input.reveal = !g.input.reveal;
    looking = setTimeout(() => {
      g.input.reveal = false;
    }, LOOK);
  });
  menu(g);
  addEventListener("pagehide", () => {
    if (g.mode === "play") save(g);
  });
  // after a reload there is no button to press, so any first touch wakes the sound up
  // (a phone counts it as a touch only when the finger leaves the glass)
  for (const e of ["pointerdown", "pointerup", "touchend", "keydown"])
    addEventListener(e, () => g.sound.unlock(), { capture: true });
  await story(g);
}
