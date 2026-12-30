// Who is on the set, where they stand and what they do when nobody looks.
import { Actor } from "../characters/actor.js";
import { SPOT } from "../world/terrain.js";
import { flex } from "./flex.js";
import * as P from "./poses.js";
import { Runner } from "./runner.js";
import { Walker } from "./walker.js";

export const HOME = {
  ded: { x: -1.2, z: 2.6, face: -0.5 },
  babka: { x: SPOT.press.x, z: SPOT.press.z, face: 0.45, pose: P.handsOnHips },
  vnuchka: { x: 9.4, z: -3.6, face: -0.3, pose: P.lats },
  zhuchka: { x: 15.4, z: -2.0, face: -0.7 },
  koshka: { x: 1.4, z: -6.9, face: 0.1, pose: P.armsFolded },
  myshka: { x: SPOT.stump.x + 1.0, z: SPOT.stump.z + 0.9, face: 0.9, pose: P.lats },
};

/** Places in the chain, left to right; everybody faces the turnip and stands an arm's length from the belt in front. */
export const SLOT = {
  ded: -1.95,
  babka: -0.8,
  vnuchka: 0.15,
  zhuchka: 1.5,
  koshka: 3.1,
  myshka: 4.15,
};
export const SLOT_Z = 1.0,
  SLOT_FACE = -Math.PI / 2;

export class Cast {
  constructor(game) {
    this.g = game;
    this.list = [];
    this.w = {};
  }

  async load(name, onDone) {
    const a = await Actor.load(name);
    this[name] = a;
    a.base = P.lats(a.rig);
    a.snap(a.base);
    a.group.visible = false;
    this.g.app.scene.add(a.group);
    onDone?.();
    return a;
  }

  /** Give someone legs and a place. */
  enter(name, at = HOME[name]) {
    const a = this[name],
      w = (this.w[name] = new (name === "ded" ? Runner : Walker)(this.g, a, {
        speed: { ded: 2.0, koshka: 2.1, zhuchka: 2.3, myshka: 1.3 }[name] ?? 1.7,
        weight: name === "myshka" ? 1.4 : 1,
      }));
    w.idle = at.pose ? at.pose(a.rig) : a.base;
    w.idlePose = flex(a, w);
    w.place(at.x, at.z, at.face);
    a.group.visible = true;
    if (!this.list.includes(a)) this.list.push(a);
    return a;
  }
  /** Whoever has joined stands in the chain between the scenes. */
  line(name) {
    const { rig } = this[name],
      w = this.w[name];
    w.idle = rig.quad ? rig.base() : P.lats(rig);
    w.place(SLOT[name], SLOT_Z, SLOT_FACE);
  }
  hide(name) {
    const a = this[name];
    a.group.visible = false;
    this.list = this.list.filter((x) => x !== a);
  }

  update(dt, t) {
    for (const a of this.list) {
      if (!a.script) this.w[a.name]?.update(dt);
      a.update(dt, t);
    }
  }
}
