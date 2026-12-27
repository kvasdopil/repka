// node tools/art.mjs [file...]: makes the pictures in art/prompts.json with the gpt-image CLI, a few at a time. Skips files that exist unless named.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, ".."),
  cfg = JSON.parse(fs.readFileSync(path.join(root, "art/prompts.json"), "utf8")),
  only = process.argv.slice(2);
const todo = cfg.images.filter((i) =>
  only.length ? only.includes(i.file) : !fs.existsSync(path.join(root, "art/src", i.file)),
);
const one = (i) =>
  new Promise((ok) => {
    const t = Date.now(),
      text = [cfg[i.use] ?? "", i.prompt].filter(Boolean).join("\n\n"),
      a = [
        "-p",
        text,
        "-o",
        path.join(root, "art/src", i.file),
        "-s",
        i.size,
        "-q",
        i.q,
        ...(i.t ? ["-t"] : []),
      ],
      c = spawn("gpt-image", a);
    let err = "";
    c.stderr.on("data", (d) => {
      err += d;
    });
    c.on("close", (code) => {
      console.log(
        `${code ? "FAIL" : "ok"} ${i.file} ${((Date.now() - t) / 1000).toFixed(0)}s ${err.trim().slice(0, 300)}`,
      );
      ok();
    });
  });
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (todo.length) await one(todo.shift());
  }),
);
