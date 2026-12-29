// Tells GoatCounter how far people get. No script of theirs, no cookies, nothing about who plays.

const SITE = "guskov", // the account's name, as in https://NAME.goatcounter.com; while it is empty nothing is sent
  HOME = "kvasdopil.github.io"; // a copy on a disk, a dev machine or a fork is not a visit

function send(data) {
  // a browser driven by a script is a test of ours or a bot
  if (!SITE || location.hostname !== HOME || navigator.webdriver) return;
  const url = `https://${SITE}.goatcounter.com/count?${new URLSearchParams({
    ...data,
    s: screen.width,
    rnd: Math.random().toString(36).slice(2, 7), // or a cache may answer instead of them
  })}`;
  try {
    if (navigator.sendBeacon(url)) return;
  } catch {} // refused by the browser or an extension: a picture may still get through
  new Image().src = url;
}

/** Something happened. The same name from the same person within eight hours counts once. */
export const count = (name) => send({ p: name, e: true });

/** Somebody opened the page, and on what: the style sheets lay the game out for a thumb by the same sign. */
export function visit() {
  send({ p: location.pathname, r: document.referrer, q: location.search });
  count(matchMedia("(pointer: coarse)").matches ? "platform-phone" : "platform-computer");
}
