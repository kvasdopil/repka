// What the page is given as plain scripts, one for each thing: `ded.js` holds everything called `ded` or `ded-something`.
import fs from "node:fs";
import path from "node:path";

/** Every script adds its share of `all` to the object `name`. */
export function writeScripts(dir, name, all) {
  fs.rmSync(dir, { recursive: true, force: true }); // or what has been renamed would stay
  fs.mkdirSync(dir, { recursive: true });
  const things = Object.groupBy(Object.entries(all), ([key]) => key.split("-")[0]);
  for (const [thing, entries] of Object.entries(things))
    fs.writeFileSync(
      path.join(dir, `${thing}.js`),
      `Object.assign(globalThis.${name}=globalThis.${name}||{},${JSON.stringify(Object.fromEntries(entries))});\n`,
    );
}
