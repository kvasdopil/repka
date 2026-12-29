// Counting, for the game. It begins in page.js, which the page loads first.
const nobody = () => {};

export const { count, ready } = globalThis.REPKA_STATS ?? { count: nobody, ready: nobody }; // a blocker may have kept it out
