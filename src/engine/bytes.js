// Everything in the scripts of the page is base64 (ADR 0002).
export const bytes = (b64) =>
  Uint8Array.fromBase64
    ? Uint8Array.fromBase64(b64)
    : Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
