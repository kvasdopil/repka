# ADR 0008 - GitHub Pages is fed by Actions, not by a branch

Status: Active (2026-12-27)

## Decision

A push to `main` is linted, built and deployed by `.github/workflows/pages.yml` through the Pages artifact. There is no `gh-pages` branch, and `dist/` is never committed. The repository is public.

## Why

- The history stays free of built files, and the page is always what `main` builds.
- Pages on a free plan serves public repositories only.

## Trade-offs

- Everything here, prompts and picture sources included, can be read by anyone.
- CI does not play the game: a green run means that it builds, not that it works.
