import { HOSTS, offsetOf } from './remotes.mjs';

export { HOSTS };

/** FUNGLR_PORT_BASE (default 41000): shell = base, mfe_entry..mfe_feed = base+1..base+6. */
export function portBase() {
  const raw = process.env.FUNGLR_PORT_BASE;
  const base = raw === undefined || raw === '' ? 41000 : Number(raw);
  if (
    !Number.isInteger(base) ||
    base < 1024 ||
    base + HOSTS.length - 1 > 65535
  ) {
    throw new Error(`FUNGLR_PORT_BASE is not a usable port base: ${raw}`);
  }
  return base;
}

export function portOf(name) {
  const offset = offsetOf(name);
  if (offset < 0) throw new Error(`unknown host: ${name}`);
  return portBase() + offset;
}
