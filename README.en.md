# Turnip: Bulking Season

[Русский](README.md)

A point-and-click folk tale in which the whole family is bulking. After a video called “The Brutal Version of the Turnip”.

**Play: https://kvasdopil.github.io/repka/?lang=en**

The switch between English and Russian is on the title and among the buttons in the yard.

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

## Try it without hands

In the console: `GAME.ui.auto = 60` pages through the lines and plays the mini-games, `GAME.app.speed = 6` speeds up time.
