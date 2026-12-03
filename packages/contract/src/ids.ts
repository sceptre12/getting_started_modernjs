/** A new random id. */
export function newId(): string {
  return crypto.randomUUID();
}

let last = 0;

/**
 * A timestamp in ms (`performance.timeOrigin + performance.now()`), strictly
 * increasing within a page, so "newest first" never ties.
 */
export function stamp(): number {
  const now = performance.timeOrigin + performance.now();
  last = now > last ? now : last + 0.001;
  return last;
}
