// node tools/build.mjs [art]: bundles src/ into dist/, a folder that opens straight from disk. Pictures are repacked when missing or named.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { packArt } from "./pack-art.mjs";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const size = (file) => (fs.statSync(path.join(dist, file)).size / 1e6).toFixed(2) + " MB";

fs.mkdirSync(dist, { recursive: true });
if (
  process.argv.includes("art") ||
  ["art.js", "art-small.js"].some((f) => !fs.existsSync(path.join(dist, f)))
)
  await packArt(root, dist);

// a script and not a fetch, so that file:// works
for (const [folder, ext] of [
  ["models", ".bin.gz"],
  ["audio", ".mp3"],
]) {
  const dir = path.join(root, folder);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(ext));
  const data = Object.fromEntries(
    files.map((file) => [
      file.slice(0, -ext.length),
      fs.readFileSync(path.join(dir, file)).toString("base64"),
    ]),
  );
  fs.writeFileSync(
    path.join(dist, folder + ".js"),
    `globalThis.REPKA_${folder.toUpperCase()}=${JSON.stringify(data)};\n`,
  );
}

fs.copyFileSync(path.join(root, "src/index.html"), path.join(dist, "index.html"));
const css = path.join(root, "src/styles");
const sheets = ["base", "title", "hud", "dialog", "minigame", "finale", "menu"];
fs.writeFileSync(
  path.join(dist, "style.css"),
  sheets.map((n) => fs.readFileSync(path.join(css, `${n}.css`), "utf8")).join("\n"),
);

const bundle = (target, entryPoints) =>
  build({
    entryPoints,
    outdir: dist,
    bundle: true,
    minify: true,
    format: "iife",
    target,
    charset: "utf8",
    logLevel: "warning",
  });
await bundle("es2022", {
  lang: path.join(root, "src/lang/page.js"),
  game: path.join(root, "src/main.js"),
});
// a browser that cannot read the game has to be able to say so
await bundle("es2017", { early: path.join(root, "src/stats/page.js") });
console.log(
  "game.js",
  size("game.js"),
  "models.js",
  size("models.js"),
  "audio.js",
  size("audio.js"),
);
