// Shrinks art/src into what the page ships: webp files for the interface, scripts of data URIs for WebGL (file:// images would taint it)
// and another set of them for phones.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { writeScripts } from "./write-scripts.mjs";

const UI = {
  logo: 1100,
  "logo-uk": 1100,
  "logo-en": 1100,
  panel: 1200,
  gauge: 1100,
  ring: 640,
  slot: 420,
  items: 840,
  medals: 900,
  medals2: 900,
  poster: 1536,
};
// portraits drawn one by one, laid into the frames of the two sheets: the sheet, the cell, the radius of the hole
const BUSTS = {
  vnuchka: ["medals", 2, 204],
  koshka: ["medals", 4, 204],
  myshka: ["medals", 5, 204],
  krot: ["medals2", 0, 197],
  gus: ["medals2", 2, 197],
  kolobok: ["medals2", 3, 204],
};
const SCENE = {
  soil: [1024, 74],
  bark: [1024, 74],
  rock: [1024, 74],
  wood: [1024, 74],
  blin: [768, 78],
};
// painted skins: the colour, and the small forms that the mesh has no triangles for. They and the things are webp, each with the least
// quality at which it is no further from its source than a JPEG of 84 was; the ground, the sky and the leaves gain nothing from it
const SKINS = {
  "ded-color": [2048, 79],
  "ded-normal": [2048, 81],
  "babka-color": [2048, 80],
  "babka-normal": [2048, 79],
  "vnuchka-color": [2048, 81],
  "vnuchka-normal": [2048, 82],
  "zhuchka-color": [2048, 78],
  "zhuchka-normal": [2048, 79],
  "koshka-color": [2048, 84],
  "koshka-normal": [2048, 84],
  "myshka-color": [2048, 76],
  "myshka-normal": [2048, 81],
  "krot-color": [2048, 81],
  "krot-normal": [2048, 82],
  "repka-color": [2048, 77],
  "repka-normal": [2048, 82],
  "gus-color": [2048, 70],
  "gus-normal": [2048, 81],
  "kolobok-color": [2048, 84],
  "kolobok-normal": [2048, 79],
};
// things: the same, and how rough and how much of a metal
const THINGS = {
  "kreslo-color": [2048, 75],
  "kreslo-normal": [2048, 78],
  "kreslo-surface": [1024, 70],
  "disk-color": [1024, 77],
  "disk-normal": [1024, 70],
  "disk-surface": [512, 70],
  "girya-color": [1024, 70],
  "girya-normal": [1024, 70],
  "girya-surface": [512, 70],
  "chugun-color": [1024, 80],
  "chugun-normal": [1024, 70],
  "chugun-surface": [512, 70],
  "kost-color": [1024, 73],
  "kost-normal": [1024, 70],
  "kost-surface": [512, 70],
  "syr-color": [1024, 70],
  "syr-normal": [1024, 70],
  "syr-surface": [512, 70],
  "magnitofon-color": [1024, 79],
  "magnitofon-normal": [1024, 70],
  "magnitofon-surface": [512, 70],
  "pen-color": [1024, 75],
  "pen-normal": [1024, 70],
  "pen-surface": [512, 70],
  "kolodec-color": [1024, 75],
  "kolodec-normal": [1024, 70],
  "kolodec-surface": [512, 70],
  "budka-color": [1024, 73],
  "budka-normal": [1024, 70],
  "budka-surface": [512, 70],
  "shlem-color": [1024, 70],
  "shlem-normal": [1024, 87],
  "shlem-surface": [512, 70],
  "izba-color": [2048, 70],
  "izba-normal": [2048, 70],
  "izba-surface": [1024, 70],
};
const VIEWS = { backdrop: [3072, 78], "backdrop-sky": [1536, 82], lair: [1536, 78] };

/** Two leaves side by side in colour, then the same two as white shapes on black: a JPEG has no transparency of its own. */
async function leafAtlas(find) {
  const W = 512,
    H = 1024;
  const parts = await Promise.all(
    ["leaf", "leaf2"].map(async (n, i) => {
      const leaf = await sharp(await sharp(find(n)).trim().toBuffer())
        .resize(W - 16, H - 16, { fit: "fill" })
        .extend({ top: 8, bottom: 8, left: 8, right: 8, background: "#0000" })
        .png()
        .toBuffer();
      // the green runs on past the edge, or the edge would shine white from afar
      const under = await sharp(leaf).blur(14).flatten({ background: "#3d5f22" }).png().toBuffer();
      return [
        { input: under, left: i * W, top: 0 },
        { input: leaf, left: i * W, top: 0 },
        {
          input: await sharp(leaf).extractChannel("alpha").toColourspace("srgb").png().toBuffer(),
          left: (i + 2) * W,
          top: 0,
        },
      ];
    }),
  );
  return sharp({ create: { width: 4 * W, height: H, channels: 3, background: "#000" } })
    .composite(parts.flat())
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
}

/** A sheet of medallions with the new faces in the old iron. */
async function medals(find, sheet) {
  const CELL = 512,
    pieces = Object.entries(BUSTS).filter(([, [s]]) => s === sheet);
  return sharp(find(sheet))
    .composite(
      await Promise.all(
        pieces.map(async ([n, [, cell, r]]) => {
          const d = r * 2,
            // the frame throws a shadow on the painting, which also hides the seam
            lid = Buffer.from(
              `<svg width="${d}" height="${d}"><radialGradient id="g"><stop offset="0.9" stop-opacity="0"/><stop offset="1" stop-opacity="0.6"/></radialGradient><rect width="${d}" height="${d}" fill="url(#g)"/></svg>`,
            ),
            hole = Buffer.from(
              `<svg width="${d}" height="${d}"><circle cx="${r}" cy="${r}" r="${r - 0.5}"/></svg>`,
            );
          return {
            input: await sharp(find(`bust-${n}`))
              .resize(d, d)
              .ensureAlpha()
              .modulate({ brightness: 1.15, saturation: 0.92 }) // the older ones stand before lighter gold
              .composite([{ input: lid }, { input: hole, blend: "dest-in" }])
              .png()
              .toBuffer(),
            left: (cell % 3) * CELL + 255 - r,
            top: Math.floor(cell / 3) * CELL + 255 - r,
          };
        }),
      ),
    )
    .png()
    .toBuffer();
}

/** Pieces cut out of the generated sheets: a rivet, a nine-slice plate without rivets, pointer cursors. */
async function cutouts(find, img) {
  const button = sharp(find("button")),
    { width: W, height: H } = await button.metadata(),
    k = W / 1000;
  const px = (n) => Math.round(n * k),
    part = (left, top, width, height) =>
      sharp(find("button")).extract({ left, top, width, height }).png().toBuffer();
  const r = px(37),
    rivet = await part(px(69.5) - r, px(170) - r, r * 2, r * 2);
  const disc = Buffer.from(
    `<svg width="${r * 2}" height="${r * 2}"><circle cx="${r}" cy="${r}" r="${r - 2}"/></svg>`,
  );
  await sharp(rivet)
    .composite([{ input: disc, blend: "dest-in" }])
    .png()
    .toBuffer()
    .then((b) => sharp(b).resize(64).webp({ quality: 88 }).toFile(path.join(img, "rivet.webp")));
  const top = px(122),
    low = px(218),
    a = await part(0, 0, W, top),
    b = await part(0, low, W, H - low);
  await sharp({ create: { width: W, height: top + H - low, channels: 4, background: "#0000" } })
    .composite([
      { input: a, left: 0, top: 0 },
      { input: b, left: 0, top },
    ])
    .png()
    .toBuffer()
    .then((x) => sharp(x).resize(900).webp({ quality: 86 }).toFile(path.join(img, "plate.webp")));
  const { width: w, height: h } = await sharp(find("hands")).metadata(),
    names = ["point", "use", "talk", "walk"];
  await Promise.all(
    names.map(async (n, i) =>
      sharp(
        await sharp(find("hands"))
          .extract({
            left: (i % 2) * (w >> 1),
            top: (i >> 1) * (h >> 1),
            width: w >> 1,
            height: h >> 1,
          })
          .png()
          .toBuffer(),
      )
        .trim()
        .resize(46, 46, { fit: "contain", position: "left top", background: "#0000" })
        .png({ palette: true })
        .toFile(path.join(img, `cur-${n}.png`)),
    ),
  );
}

/** What a messenger shows under a link to the game: the poster with the logo in its dark foot. A JPEG, because not all of them read webp. */
async function preview(find, img) {
  const W = 1200,
    H = 630,
    logo = await sharp(find("logo"))
      .resize({ width: 500 })
      .png()
      .toBuffer({ resolveWithObject: true });
  await sharp(find("poster"))
    .resize({ width: W, height: H, fit: "cover", position: "top" })
    .composite([
      {
        input: Buffer.from(
          `<svg width="${W}" height="${H}"><linearGradient id="g" x2="0" y2="1"><stop offset="0.5" stop-opacity="0"/><stop offset="0.85" stop-opacity="0.8"/></linearGradient><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`,
        ),
      },
      {
        input: logo.data,
        left: (W - logo.info.width) >> 1,
        top: H - logo.info.height - 14,
      },
    ])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(img, "preview.jpg"));
}

export async function packArt(root, dist) {
  const src = path.join(root, "art/src");
  const img = path.join(dist, "img");
  fs.mkdirSync(img, { recursive: true });
  const find = (n) =>
    ["png", "jpg"].map((e) => path.join(src, `${n}.${e}`)).find((f) => fs.existsSync(f));

  await Promise.all(
    Object.entries(UI).map(async ([n, w]) =>
      sharp(n.startsWith("medals") ? await medals(find, n) : find(n))
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 84, alphaQuality: 90 })
        .toFile(path.join(img, `${n}.webp`)),
    ),
  );

  await cutouts(find, img);
  await preview(find, img);

  const uri = async (n, file, w, q, type = "jpeg") => [
    n,
    `data:image/${type};base64,` +
      (
        await sharp(find(file))
          .resize({ width: w, withoutEnlargement: true })
          .removeAlpha()
          .toFormat(type, {
            quality: q,
            ...(type === "webp" ? { effort: 5, smartSubsample: true } : { mozjpeg: true }),
          })
          .toBuffer()
      ).toString("base64"),
  ];
  const shared = Promise.all([
    ...Object.entries(SCENE).map(([n, [w, q]]) => uri(n, `tex-${n}`, w, q)),
    ...Object.entries(VIEWS).map(([n, [w, q]]) => uri(n, n, w, q)),
    leafAtlas(find).then((b) => ["leaf", "data:image/jpeg;base64," + b.toString("base64")]),
  ]);
  // skins and things take nine tenths of the memory; at half the size they take a quarter of that
  await Promise.all(
    [
      ["art", 1],
      ["art-small", 0.5],
    ].map(async ([folder, k]) => {
      const list = await Promise.all(
        Object.entries({ ...SKINS, ...THINGS }).map(([n, [w, q]]) => uri(n, n, w * k, q, "webp")),
      );
      const all = Object.fromEntries([...(await shared), ...list]);
      writeScripts(path.join(dist, folder), "REPKA_ART", all);
    }),
  );
  const kb = fs.readdirSync(img).reduce((s, f) => s + fs.statSync(path.join(img, f)).size, 0) / 1e3;
  console.log("img", kb.toFixed(0), "KB");
}
