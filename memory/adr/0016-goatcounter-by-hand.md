# ADR 0016 - Visits are counted by GoatCounter, without its script

Status: Active (2026-12-29)

## Decision

`src/game/stats.js` sends page views and a few events to the `/count` address of a hosted GoatCounter account. Their `count.js` is not loaded.

## Why

- Pages serves files only, so somebody else has to do the counting. GoatCounter is free for a site of this size, has events, and needs neither cookies nor a personal identifier.
- Its documentation allows calling `/count` directly and promises that the parameters stay. That is a dozen lines, and no foreign code runs on the page.
- `sendBeacon` and a picture work without `fetch` ([ADR 0002](0002-runs-straight-from-disk.md)).

## Trade-offs

- Blockers know the address, so some players are missing from the numbers. Compare the numbers with each other and do not take them for a head count.
- The visitor's address reaches GoatCounter, as it reaches Google with the typeface. It is used to tell visitors apart for eight hours.
- The name of the account is in a public repository. It lets anyone send false hits, as with every counter in a page.
