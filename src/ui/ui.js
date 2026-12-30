// Forged-iron interface: dialogue, inventory, strain gauge, mini-game widgets. All text goes through textContent, and is translated here:
// scenes hand over Russian, unless they put a line together themselves.
import { num, onLang, put, tr } from "../lang/index.js";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
/** A gauge from 0 to 1. */
const fill = (id, x) => $(id).style.setProperty("--full", Math.max(0, Math.min(1, x)));
export const NAMES = {
  ded: "Дед",
  babka: "Бабка",
  vnuchka: "Внучка",
  zhuchka: "Жучка",
  koshka: "Кошка",
  myshka: "Мышка",
  krot: "Крот",
  repka: "Репка",
  gus: "Гусь",
  kolobok: "Колобок",
  pike: "Щука",
  gora: "Гора",
  narrator: "",
};
const MEDAL = ["ded", "babka", "vnuchka", "zhuchka", "koshka", "myshka"],
  GUESTS = ["krot", "repka", "gus", "kolobok", "pike", "gora"];
export const ITEMS = {
  bone: ["Мамонтова кость", 0],
  cream: ["Сметана, 30%", 1],
  cheese: ["Сыр", 2],
  chalk: ["Магнезия", 4],
};

/** Px that a small plate may be from where it belongs. */
const NEAR = 44;

/** The free place for a plate nearest to where it would like to hang, `far` away at most: up or down first, then a step aside. */
function space(taken, x, y, w, h, far = Infinity) {
  for (const side of [0, 1, -1, 2, -2]) {
    const px = x + side * (w * 0.6 + 8);
    if (px < 4 || px + w > innerWidth - 4 || Math.abs(px - x) > far) continue;
    for (let k = 0; k < Math.min(far, innerHeight); k += 6)
      for (const py of k ? [y - k, y + k] : [y]) {
        if (py < 4 || py + h > innerHeight - 4) continue;
        if (
          !taken.some(
            (o) =>
              px < o.right + 3 && o.left < px + w + 3 && py < o.bottom + 3 && o.top < py + h + 3,
          )
        )
          return new DOMRect(px, py, w, h);
      }
  }
  return null;
}

export class UI {
  constructor(sound) {
    this.s = sound;
    this.wait = null;
    this.have = [];
    this.team = [];
    for (const n of MEDAL) {
      const d = el("button", "medal off");
      d.id = "m-" + n;
      d.type = "button";
      d.dataset.i = MEDAL.indexOf(n);
      d.style.setProperty("--x", MEDAL.indexOf(n) % 3);
      d.style.setProperty("--y", Math.floor(MEDAL.indexOf(n) / 3));
      $("team").append(d);
    }
    $("dialog").addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      e.stopPropagation();
      this.nudge();
    });
    addEventListener("keydown", (e) => {
      if (
        ["Space", "Enter"].includes(e.code) &&
        !$("menu").open && // its buttons need these keys
        !$("dialog").hidden &&
        !$("choices").childElementCount
      ) {
        e.preventDefault();
        if (!e.repeat) this.nudge(); // a key that is held down turns one page
      }
    });
    this.setTest(300, true);
    const names = () => {
      for (const n of MEDAL) $("m-" + n).title = tr(NAMES[n]);
    };
    names();
    onLang(() => {
      names();
      this.inv();
      this.setTest(this.test, true);
    });
  }
  goal(t) {
    if (this.goalText === t) return;
    this.goalText = t;
    put($("goal"), t);
    $("goalbox").classList.remove("new");
    void $("goalbox").offsetWidth;
    $("goalbox").classList.add("new");
  }
  hud(on) {
    $("hud").classList.toggle("off", !on);
  }
  setTest(v, quiet) {
    this.test = v;
    fill("testfill", v / 9000);
    $("testnum").textContent = tr("{0} нг/дл", num(v));
    if (!quiet) {
      $("test").classList.remove("bump");
      void $("test").offsetWidth;
      $("test").classList.add("bump");
    }
  }
  join(n) {
    this.team.push(n);
    const m = $("m-" + n);
    m?.classList.remove("off");
    m?.classList.add("pop");
  }
  give(id) {
    if (!this.have.includes(id)) this.have.push(id);
    this.inv();
    this.toast(tr("Взято: {0}", tr(ITEMS[id][0])));
  }
  take(id) {
    this.have = this.have.filter((x) => x !== id);
    this.inv();
  }
  inv() {
    const b = $("inv");
    b.replaceChildren();
    for (const id of this.have) {
      const s = el("button", "slot"),
        name = tr(ITEMS[id][0]);
      s.type = "button";
      s.title = name;
      s.setAttribute("aria-label", name);
      s.dataset.item = id;
      const i = el("i");
      i.style.setProperty("--x", ITEMS[id][1] % 3);
      i.style.setProperty("--y", Math.floor(ITEMS[id][1] / 3));
      s.append(i, el("span", "", name));
      s.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        this.onItem?.(id);
      });
      b.append(s);
    }
  }
  toast(t, egg) {
    const d = el("div", egg ? "toast egg" : "toast", tr(t));
    $("toasts").append(d);
    setTimeout(() => d.classList.add("out"), egg ? 4200 : 2300);
    setTimeout(() => d.remove(), egg ? 4900 : 3000);
  }
  shout(t, cls = "") {
    const d = this.letters(t, cls);
    if (!/^\d+$/.test(t)) this.s.accent(cls === "bad");
    setTimeout(() => d.remove(), 1900);
  }
  /** The same letters without the blow; whoever puts them up takes them away. */
  letters(t, cls = "") {
    const d = el("div", "shout " + cls, tr(t));
    $("shouts").replaceChildren(d);
    return d;
  }
  /** A plate at the lower edge that ends a long scene, as Escape does. Returns what takes it away again. */
  skip(f) {
    const b = $("skip"),
      key = (e) => e.code === "Escape" && !$("menu").open && f();
    b.hidden = false;
    b.onclick = f;
    addEventListener("keydown", key);
    return () => {
      b.hidden = true;
      b.onclick = null;
      removeEventListener("keydown", key);
    };
  }
  /**
   * Name plates hanging over things in the yard. While somebody looks round, `body` is where Ded is in the picture: then they can be
   * tapped, make room for him and for each other, and show their rank (Input.rank).
   */
  labels(list, body) {
    const box = $("labels");
    while (box.childElementCount < list.length) {
      const d = el("div", "label");
      d.dataset.label = box.childElementCount;
      box.append(d);
    }
    box.classList.toggle("all", !!body);
    // what hangs there already, the frame of the screen included
    const put = body
      ? [$("goalbox"), $("test"), $("team"), ...$("inv").children, ...$("tools").children]
          .map((e) => e.getBoundingClientRect())
          .concat(body)
      : [];
    [...box.children].forEach((d, i) => {
      const q = list[i];
      d.hidden = !q;
      if (!q) return;
      d.classList.toggle("goal", q.rank === 0);
      d.classList.toggle("small", q.rank === 2);
      const name = tr(q.text),
        text = q.off < 0 ? "‹ " + name : q.off > 0 ? name + " ›" : name;
      if (d.textContent !== text) d.textContent = text;
      const w = d.offsetWidth,
        h = d.offsetHeight,
        fit = (v, size, room) => Math.min(Math.max(v, 6), room - size - 6),
        x = fit(q.x - w / 2, w, innerWidth),
        y = fit(q.y - h * 1.15, h, innerHeight);
      // a small one that has to go far from its thing would only say where it is not
      const r = body
        ? space(put, x, y, w, h, q.rank === 2 ? NEAR : Infinity)
        : new DOMRect(x, y, w, h);
      d.hidden = !r;
      if (!r) return;
      put.push(r);
      d.style.transform = `translate(${Math.round(r.x)}px,${Math.round(r.y)}px)`;
    });
  }

  /** The number of the plate at this point or, for a finger, of the nearest one within `slack` px: the small ones are smaller than it. */
  plate(x, y, slack) {
    const far = (d) => {
      const r = d.getBoundingClientRect();
      return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    };
    const [best] = [...$("labels").children]
      .filter((d) => !d.hidden)
      .map((d) => [far(d), d.dataset.label])
      .filter(([d]) => d <= slack)
      .sort((a, b) => a[0] - b[0]);
    return best?.[1];
  }

  /** A tap anywhere or a key turns the page, unless it is the last of a hail of them from an exercise. */
  nudge() {
    if ($("dialog").hidden || performance.now() < (this.deaf ?? 0)) return;
    this.advance();
  }

  advance() {
    if (this.typing) {
      this.typing = false;
      return;
    }
    const w = this.wait;
    if (w && !$("choices").childElementCount) {
      this.wait = null;
      w();
    }
  }
  /** Shows a line and resolves on click; with choices resolves to the index picked. */
  async say(who, line, choices) {
    const text = tr(line);
    $("dialog").hidden = false;
    $("dialog").classList.toggle("tell", who === "narrator");
    put($("who"), NAMES[who] ?? "");
    const p = $("portrait"),
      guest = GUESTS.indexOf(who),
      i = guest < 0 ? MEDAL.indexOf(who) : guest;
    p.hidden = i < 0;
    p.classList.toggle("guest", guest >= 0);
    if (i >= 0) {
      p.style.setProperty("--x", i % 3);
      p.style.setProperty("--y", Math.floor(i / 3));
    }
    $("choices").replaceChildren();
    this.speaker = who;
    this.typing = true;
    this.onSpeak?.(who, true, line, !!choices);
    const L = $("line");
    L.textContent = "";
    for (let k = 0; k < text.length && this.typing && !this.hurry; k++) {
      L.textContent = text.slice(0, k + 1);
      await new Promise((r) => setTimeout(r, this.auto ? 0 : /[.!?…]/.test(text[k]) ? 130 : 21));
    }
    put(L, line);
    this.typing = false;
    this.onSpeak?.(who, false);
    if (choices)
      return new Promise((r) => {
        const born = performance.now();
        choices.forEach((c, k) => {
          const b = el("button", "plate");
          put(b, c);
          b.type = "button";
          b.addEventListener("click", () => {
            if (!this.auto && performance.now() < born + 300) return; // it grew under the finger
            this.s.clank(0.4, 1.6);
            $("choices").replaceChildren();
            r(k);
          });
          $("choices").append(b);
        });
        $("choices").firstChild?.focus({ preventScroll: true });
        if (this.auto) setTimeout(() => $("choices").firstChild?.click(), 30);
      });
    return new Promise((r) => {
      this.wait = () => r(0);
      if (this.auto) setTimeout(() => this.advance(), this.auto);
    });
  }
  async talk(lines) {
    for (const [w, t] of lines) await this.say(w, t);
    this.hush();
  }
  hush() {
    $("dialog").hidden = true;
    this.speaker = null;
  }

  /** Mini-game chrome. kind: mash | ring | balance | zone | pick */
  widget(kind, title, tip) {
    if (!kind) this.deaf = performance.now() + 700;
    $("mini").hidden = !kind;
    $("mini").dataset.kind = kind ?? "";
    if (kind) {
      put($("mtitle"), title);
      this.tip(tip);
    }
    this.fill(0);
  }
  /** What to do with the finger, under the gauge. */
  tip(t) {
    put($("mtip"), t);
  }
  fill(x) {
    fill("mfill", x);
  }
  /** The balance beam: the needle at −1..1, a safe zone of ±zone that fills up with progress. */
  beam(x, zone, k, inside, push = 0) {
    $("mini").dataset.push = Math.sign(push);
    const z = $("zone");
    $("needle").style.left = 50 + x * 46 + "%";
    z.style.left = 50 - zone * 46 + "%";
    z.style.width = zone * 92 + "%";
    z.style.backgroundSize = `${k * 100}% 100%, auto`;
    z.classList.toggle("in", inside);
  }
  /** The hand, the arc from `from` to `to`, which gives no light while it is `cold`, and the count. */
  ring(angle, from, to, hits, need, cold) {
    $("rhand").style.transform = `rotate(${angle}rad)`;
    const d = (r) => (r * 180) / Math.PI;
    $("rzone").style.background =
      `conic-gradient(from ${d(from)}deg, #ff5a1c 0 ${d(to - from)}deg, transparent 0)`;
    $("rzone").classList.toggle("cold", cold);
    $("rcount").textContent = `${hits}/${need}`;
  }
  hit(ok) {
    const r = $("mini");
    r.classList.remove("ok", "bad");
    void r.offsetWidth;
    r.classList.add(ok ? "ok" : "bad");
  }
  weight(line) {
    const t = line && tr(line);
    $("weight").hidden = !t;
    if (t) {
      $("weight").textContent = t;
      $("weight").classList.toggle("long", t.length > 12);
      $("weight").classList.remove("bump");
      void $("weight").offsetWidth;
      $("weight").classList.add("bump");
    }
  }
  progress(x) {
    fill("loadfill", x);
  }
}
export { $, el };
