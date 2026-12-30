// The page brings the bodies and the pictures one by one, and the game starts before the last of them is there.

/** Resolves when the script with this thing has come; src/index.html keeps the promises. */
export const came = (folder, name) => globalThis.REPKA_COME[`${folder}/${name.split("-")[0]}`];
