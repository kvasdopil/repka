// The two pictures of the hero, from the work folder into art/src: 4096 px, light enough for git.
import sharp from "sharp";

const JOBS = { "ded-color": ["color-beard", 92], "ded-normal": ["normal-beard", 94] };
await Promise.all(
  Object.entries(JOBS).map(([name, [from, quality]]) =>
    sharp(`build/hero/${from}.png`)
      .removeAlpha()
      .jpeg({ quality, chromaSubsampling: "4:4:4", mozjpeg: true })
      .toFile(`art/src/${name}.jpg`),
  ),
);
