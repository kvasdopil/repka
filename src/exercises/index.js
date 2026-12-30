import { squash } from "./armwrestle.js";
import { trophy } from "./barbell.js";
import { askew } from "./squat.js";

export { armwrestle } from "./armwrestle.js";
export { barbell } from "./barbell.js";
export { pullups } from "./pullups.js";
export { pushups } from "./pushups.js";
export { squat } from "./squat.js";

/** What the exercise with each of them leaves in the yard for good, by whoever stands in the chain after it. */
const TRACE = { babka: trophy, vnuchka: askew, myshka: squash };
/** The yard is built anew after a reload, and this puts the traces back. */
export function traces(g, team) {
  for (const n of team) TRACE[n]?.(g);
}
