# Turnip: Bulking Season

[Русский](README.md)

A point-and-click folk tale in which the whole family is bulking. After a video called “The Brutal Version of the Turnip”.

**Play: https://kvasdopil.github.io/repka/?lang=en**

English, Ukrainian and Russian: the game asks on the first visit, and the switch is on the title and in the menu in the yard.

## Build it

```bash
npm ci
```

```bash
npm run build
```

Then open `dist/index.html` straight from disk, no server needed.

After changing anything in `art/src`, repack the pictures: `npm run build -- art`. Before a commit: `npm run lint` and `npm run format`.

Every push to `main` is checked, built and published on GitHub Pages (`.github/workflows/pages.yml`).

## How it is made

- [`memory/structure.md`](memory/structure.md): what lives in which folder
- [`memory/spec/`](memory/spec/index.md): what the game has to do: looks, tale, exercises, running, saving
- [`memory/adr/`](memory/adr/index.md): why it is done this way
- [`memory/plans/known-gaps.md`](memory/plans/known-gaps.md): what is not checked and not decided

## Where the movement comes from

Ded poses after a recording of a real bodybuilder from the CMU motion capture database. The data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217.

Ded walks like the giant from [Bandai-Namco-Research-Motiondataset-1](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset) (Bandai Namco Research Inc., [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)), so the walk is for non-commercial use only too. The recording was changed: the trunk, the head and the arms come from it, recalculated for Ded's body and brought together into one lap, the legs are our own.

A second walk from the same set, a hunched one, is kept in reserve: `models/spare/ded-moves-hunched.bin.gz`. To make Ded walk that way, put this file in place of `models/ded-moves.bin.gz` and build the game again.

## Where Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok come from

The bodies of Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok were generated in [Tripo](https://www.tripo3d.ai). Ded was made on the free plan, so his model is public and for non-commercial use only, Babka on a paid one. Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus, Kolobok, the mole's armchair, the rusty plate, the kettlebells, the mammoth bone, the cheese, the hut, the boombox, the stump, the well and the kennel were made through the Tripo connector, and the terms for their models depend on the plan of that account. The bones, the stance, the eyes, the shade and the pictures were finished by the scripts in `tools/hero`, the armchair, the plate, the kettlebells, the bone, the cheese, the hut, the boombox, the stump, the well and the kennel by `tools/thing.sh`. The source models are in `models/source`, on the same terms.

## Try it without hands

In the console: `GAME.ui.auto = 60` pages through the lines and plays the mini-games, `GAME.app.speed = 6` speeds up time.
