// node tools/shot.mjs <hash|-> <outdir> [WxH] [touch] [en|uk|ask] [webgl] <<< '[{"js":"...","wait":500,"shot":"a.png"}]' : drives the built page in headless Chrome on the real GPU.
// With `ask` the link names no language, as on a first visit.
// With `webgl` the page draws as in a browser without WebGPU.
// With `touch` the page sees a phone, and a step may lay fingers on it: {"fingers":"[[x,y],...]"}, an expression; an empty list lifts them all.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [hash, out, size = "1280x720", ...flags] = process.argv.slice(2),
  touch = flags.includes("touch"),
  lang = ["en", "uk"].find((l) => flags.includes(l)) ?? "ru",
  steps = JSON.parse(fs.readFileSync(0, "utf8")),
  [W, H] = size.split("x").map(Number);
fs.mkdirSync(out, { recursive: true });
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "repka-"));
const page =
  "file://" +
  path.resolve(import.meta.dirname, "../dist/index.html") +
  (flags.includes("ask") ? "?" : "?lang=" + lang) +
  (flags.includes("webgl") ? "&webgl" : "") +
  (hash === "-" ? "" : "#" + hash);
const ch = spawn(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    "--headless=new",
    "--remote-debugging-port=0",
    "--use-angle=metal",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--hide-scrollbars",
    "--mute-audio",
    "--autoplay-policy=no-user-gesture-required",
    `--window-size=${W},${H}`,
    "--force-device-scale-factor=1",
    `--user-data-dir=${prof}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws,
  id = 0;
const wait = new Map();
const send = (method, params = {}) =>
  new Promise((r) => {
    wait.set(++id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
const quit = (c) => {
  ch.kill();
  setTimeout(() => {
    fs.rmSync(prof, { recursive: true, force: true });
    process.exit(c);
  }, 300);
};
setTimeout(() => {
  console.log("TIMEOUT");
  quit(2);
}, 55000);
for (let i = 0; i < 60 && !ws; i++) {
  try {
    // Chrome picks a free port and writes it down: a guessed one may belong to somebody else's Chrome
    const [port] = fs.readFileSync(path.join(prof, "DevToolsActivePort"), "utf8").split("\n");
    const t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(
      (x) => x.type === "page",
    );
    if (t) ws = new WebSocket(t.webSocketDebuggerUrl);
  } catch {}
  await sleep(150);
}
if (ws.readyState !== 1)
  await new Promise((r) => {
    ws.onopen = r;
  });
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) {
    wait.get(d.id)?.(d);
    wait.delete(d.id);
  }
  if (
    d.method === "Runtime.consoleAPICalled" &&
    ["error", "warning", "log"].includes(d.params.type)
  )
    console.log(
      "[" + d.params.type + "]",
      d.params.args
        .map((a) => a.value ?? a.description)
        .join(" ")
        .slice(0, 1800),
    );
  if (d.method === "Runtime.exceptionThrown")
    console.log(
      "[EXC]",
      d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text,
    );
};
await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: W,
  height: H,
  deviceScaleFactor: 1,
  mobile: !!touch,
});
if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Page.navigate", { url: page });
const ev = async (js) => {
  const r = await send("Runtime.evaluate", {
    expression: js,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.result?.exceptionDetails)
    console.log("[EVAL]", r.result.exceptionDetails.exception?.description ?? "");
  return r.result?.result?.value;
};
for (let i = 0; i < 100 && !(await ev("!!globalThis.READY")); i++) await sleep(150);
if (!(await ev("!!globalThis.READY"))) {
  console.log("NOT READY");
}
let laid = [];
const lay = async (list) => {
  const now = list.map(([x, y, id], i) => ({ x, y, id: id ?? i })),
    gone = laid.filter((p) => !now.some((q) => q.id === p.id)),
    type = gone.length ? "touchEnd" : now.length > laid.length ? "touchStart" : "touchMove";
  laid = now;
  // an end names the fingers that leave; an empty one lifts them all
  await send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type !== "touchEnd" ? now : now.length ? gone : [],
  });
};
for (const s of steps) {
  if (s.js) {
    const v = await ev(s.js);
    if (v !== undefined && s.log !== false && v !== null && typeof v !== "function")
      console.log("=>", JSON.stringify(v).slice(0, 1500));
  }
  if (s.fingers) await lay(await ev(s.fingers));
  for (let i = 0; s.until && i < 260 && !(await ev(s.until)); i++) await sleep(100);
  await sleep(s.wait ?? 300);
  if (s.shot) {
    const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 });
    fs.writeFileSync(path.join(out, s.shot), Buffer.from(r.result.data, "base64"));
    console.log("shot", s.shot);
  }
}
quit(0);
