// Forged-iron interface: dialogue, inventory, strain gauge, mini-game widgets. All text goes through textContent.
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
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
      d.title = NAMES[n];
      d.style.setProperty("--x", MEDAL.indexOf(n) % 3);
      d.style.setProperty("--y", Math.floor(MEDAL.indexOf(n) / 3));
      $("team").append(d);
    }
    $("dialog").addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      e.stopPropagation();
      this.advance();
    });
    addEventListener("keydown", (e) => {
      if (
        ["Space", "Enter"].includes(e.code) &&
        !$("dialog").hidden &&
        !$("choices").childElementCount
      ) {
        e.preventDefault();
        this.advance();
      }
    });
    this.setTest(300, true);
  }
  goal(t) {
    this.goalText = t;
    if ($("goal").textContent === t) return;
    $("goal").textContent = t;
    $("goalbox").classList.remove("new");
    void $("goalbox").offsetWidth;
    $("goalbox").classList.add("new");
  }
  hud(on) {
    $("hud").classList.toggle("off", !on);
  }
  setTest(v, quiet) {
    this.test = v;
    $("testfill").style.width = Math.min(100, (v / 9000) * 100) + "%";
    $("testnum").textContent = v.toLocaleString("ru-RU") + " нг/дл";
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
    this.toast("Взято: " + ITEMS[id][0]);
  }
  take(id) {
    this.have = this.have.filter((x) => x !== id);
    this.inv();
  }
  inv() {
    const b = $("inv");
    b.replaceChildren();
    for (const id of this.have) {
      const s = el("button", "slot");
      s.type = "button";
      s.title = ITEMS[id][0];
      s.setAttribute("aria-label", ITEMS[id][0]);
      s.dataset.item = id;
      const i = el("i");
      i.style.setProperty("--x", ITEMS[id][1] % 3);
      i.style.setProperty("--y", Math.floor(ITEMS[id][1] / 3));
      s.append(i, el("span", "", ITEMS[id][0]));
      s.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        this.onItem?.(id);
      });
      b.append(s);
    }
  }
  toast(t, egg) {
    const d = el("div", egg ? "toast egg" : "toast", t);
    $("toasts").append(d);
    setTimeout(() => d.classList.add("out"), egg ? 4200 : 2300);
    setTimeout(() => d.remove(), egg ? 4900 : 3000);
  }
  shout(t, cls = "") {
    const d = el("div", "shout " + cls, t);
    $("shouts").replaceChildren(d);
    setTimeout(() => d.remove(), 1900);
  }
  /** Name plates hanging over things in the yard. */
  labels(list) {
    const box = $("labels");
    while (box.childElementCount < list.length) box.append(el("div", "label"));
    [...box.children].forEach((d, i) => {
      const q = list[i];
      d.hidden = !q;
      if (q) {
        if (d.textContent !== q.text) d.textContent = q.text;
        d.style.transform = `translate(${Math.round(Math.min(Math.max(q.x, d.offsetWidth / 2 + 6), innerWidth - d.offsetWidth / 2 - 6))}px,${Math.round(q.y)}px) translate(-50%,-115%)`;
      }
    });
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
  async say(who, text, choices) {
    $("dialog").hidden = false;
    $("dialog").classList.toggle("tell", who === "narrator");
    $("who").textContent = NAMES[who] ?? "";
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
    this.onSpeak?.(who, true);
    const L = $("line");
    L.textContent = "";
    for (let k = 0; k < text.length && this.typing && !this.hurry; k++) {
      L.textContent = text.slice(0, k + 1);
      if (k % 3 === 0 && /[а-яё]/i.test(text[k])) this.s.syllable(who);
      await new Promise((r) => setTimeout(r, this.auto ? 0 : /[.!?…]/.test(text[k]) ? 130 : 21));
    }
    L.textContent = text;
    this.typing = false;
    this.onSpeak?.(who, false);
    if (choices)
      return new Promise((r) => {
        choices.forEach((c, k) => {
          const b = el("button", "plate", c);
          b.type = "button";
          b.addEventListener("click", () => {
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
    $("mini").hidden = !kind;
    $("mini").dataset.kind = kind ?? "";
    if (kind) {
      $("mtitle").textContent = title;
      $("mtip").textContent = tip;
    }
    this.fill(0);
  }
  fill(x) {
    $("mfill").style.width = Math.max(0, Math.min(1, x)) * 100 + "%";
  }
  /** The balance beam: the needle at −1..1, a safe zone of ±zone that fills up with progress. */
  beam(x, zone, k, inside) {
    const z = $("zone");
    $("needle").style.left = 50 + x * 46 + "%";
    z.style.left = 50 - zone * 46 + "%";
    z.style.width = zone * 92 + "%";
    z.style.backgroundSize = `${k * 100}% 100%, auto`;
    z.classList.toggle("in", inside);
  }
  ring(angle, from, to, hits, need) {
    $("rhand").style.transform = `rotate(${angle}rad)`;
    const d = (r) => (r * 180) / Math.PI;
    $("rzone").style.background =
      `conic-gradient(from ${d(from)}deg, #ff5a1c 0 ${d(to - from)}deg, transparent 0)`;
    $("rcount").textContent = `${hits}/${need}`;
  }
  hit(ok) {
    const r = $("mini");
    r.classList.remove("ok", "bad");
    void r.offsetWidth;
    r.classList.add(ok ? "ok" : "bad");
  }
  weight(t) {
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
    $("loadfill").style.width = x * 100 + "%";
  }
}
export { $, el };
