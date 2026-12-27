// node tools/build.mjs [art]: bundles src/ into dist/, a folder that opens straight from disk. Pictures are repacked when missing or named.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { packArt } from "./pack-art.mjs";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const size = (file) => (fs.statSync(path.join(dist, file)).size / 1e6).toFixed(2) + " MB";

fs.mkdirSync(dist, { recursive: true });
if (process.argv.includes("art") || !fs.existsSync(path.join(dist, "art.js")))
  await packArt(root, dist);

// a script and not a fetch, so that file:// works
const models = path.join(root, "models");
fs.writeFileSync(
  path.join(dist, "models.js"),
  `globalThis.REPKA_MODELS=${JSON.stringify(
    Object.fromEntries(
      fs
        .readdirSync(models)
        .filter((f) => f.endsWith(".bin.gz"))
        .map((f) => [f.slice(0, -7), fs.readFileSync(path.join(models, f)).toString("base64")]),
    ),
  )};\n`,
);

fs.copyFileSync(path.join(root, "src/index.html"), path.join(dist, "index.html"));
const css = path.join(root, "src/styles");
const sheets = ["base", "title", "hud", "dialog", "minigame", "finale"];
fs.writeFileSync(
  path.join(dist, "style.css"),
  sheets.map((n) => fs.readFileSync(path.join(css, `${n}.css`), "utf8")).join("\n"),
);

await build({
  entryPoints: { lang: path.join(root, "src/lang/page.js"), game: path.join(root, "src/main.js") },
  outdir: dist,
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  charset: "utf8",
  logLevel: "warning",
});
console.log("game.js", size("game.js"), "models.js", size("models.js"));
