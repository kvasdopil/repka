// node tools/build.mjs [art]: bundles src/ into dist/, a folder that opens straight from disk. Pictures are repacked when missing or named.
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { packArt } from "./pack-art.mjs";
import { slim } from "./slim-models.mjs";
import { writeScripts } from "./write-scripts.mjs";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const MB = (bytes) => (bytes / 1e6).toFixed(2) + " MB";

fs.mkdirSync(dist, { recursive: true });
if (
  process.argv.includes("art") ||
  ["art", "art-small"].some((f) => !fs.existsSync(path.join(dist, f)))
)
  await packArt(root, dist);

// a script and not a fetch, so that file:// works
for (const [folder, ext, ready] of [
  ["models", ".bin.gz", slim],
  ["audio", ".mp3", (file) => file],
]) {
  const dir = path.join(root, folder);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(ext));
  const data = Object.fromEntries(
    files.map((file) => [
      file.slice(0, -ext.length),
      ready(fs.readFileSync(path.join(dir, file))).toString("base64"),
    ]),
  );
  writeScripts(path.join(dist, folder), `REPKA_${folder.toUpperCase()}`, data);
}

// the page has to know what to ask for, and how much of it has come: the scripts of every folder with their size, the light ones first
const files = Object.fromEntries(
  ["models", "art", "art-small", "audio"].map((folder) => [
    folder,
    fs
      .readdirSync(path.join(dist, folder))
      .map((f) => [`${folder}/${path.parse(f).name}`, fs.statSync(path.join(dist, folder, f)).size])
      .sort((a, b) => a[1] - b[1]),
  ]),
);
const calm = files.audio.findIndex(([name]) => name === "audio/calm");
files.audio.unshift(...files.audio.splice(calm, 1)); // the yard plays it from the first minute
fs.writeFileSync(
  path.join(dist, "index.html"),
  fs
    .readFileSync(path.join(root, "src/index.html"), "utf8")
    .replace("<!-- REPKA_FILES -->", `<script>REPKA_FILES=${JSON.stringify(files)}</script>`),
);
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
  `game.js ${MB(fs.statSync(path.join(dist, "game.js")).size)},`,
  Object.entries(files)
    .map(([folder, list]) => `${folder} ${MB(list.reduce((sum, [, size]) => sum + size, 0))}`)
    .join(", "),
);
