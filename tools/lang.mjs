// node tools/lang.mjs: every Russian line in the game has an English and a Ukrainian one, and no line there is left without an owner.
import fs from "node:fs";
import path from "node:path";
import { EN } from "../src/lang/en/index.js";
import { UK } from "../src/lang/uk/index.js";

const src = path.resolve(import.meta.dirname, "../src"),
  RU = /[а-яё]/i,
  // the lines, and the letters that give a forgotten Russian one away
  OTHERS = { en: [EN, RU], uk: [UK, /[ыэёъ]/i] },
  LONGEST = 160, // letters, to fit the dialogue panel on a phone
  // comments are matched first, so that a quote in one does not open a string
  TOKEN =
    /\/\/.*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\/(?![*/])(?:[^/\\\n[]|\\.|\[[^\]\n]*\])+\/[a-z]*/g;
const said = new Map(),
  wrong = [];
const say = (text, where) => said.set(text, where);

for (const f of fs.readdirSync(src, { recursive: true })) {
  if (f.startsWith("lang") || !/\.(js|html)$/.test(f)) continue;
  const text = fs.readFileSync(path.join(src, f), "utf8");
  if (f.endsWith(".js"))
    for (const [t] of text.matchAll(TOKEN)) {
      if (!RU.test(t) || /^\/[/*]/.test(t)) continue;
      if (t[0] === "`" || t[0] === "/")
        wrong.push(`${f}: not a plain string, use tr("… {0}"): ${t}`);
      else say(Function(`return ${t}`)(), f);
    }
  if (f.endsWith(".html")) {
    for (const [, t] of text.matchAll(/\sdata-t(?=[\s>])[^>]*>([^<]+)</g))
      say(t.trim().replace(/\s+/g, " "), f);
    for (const [, name, tag] of text.matchAll(/data-t-(alt|aria-label)([^>]*)/g))
      say(new RegExp(`\\s${name}="([^"]+)"`).exec(tag)[1], f);
  }
}
say("Репка: масса", "index.html");

const holes = (t) => (t.match(/\{\d\}/g) ?? []).sort().join();
for (const [name, [lines, russian]] of Object.entries(OTHERS)) {
  for (const [t, f] of said) {
    if (!Object.hasOwn(lines, t)) wrong.push(`${f}: not in lang/${name}: ${t}`);
    else if (holes(t) !== holes(lines[t])) wrong.push(`${f}: other {n} in lang/${name}: ${t}`);
  }
  for (const [t, line] of Object.entries(lines)) {
    if (!said.has(t)) wrong.push(`lang/${name}: nobody says: ${t}`);
    if (russian.test(line)) wrong.push(`lang/${name}: still Russian: ${line}`);
    if (line.length > LONGEST) wrong.push(`lang/${name}: longer than ${LONGEST}: ${line}`);
  }
}
if (wrong.length) {
  console.error(wrong.join("\n"));
  process.exit(1);
}
console.log(`${said.size} lines, all in English and Ukrainian too`);
