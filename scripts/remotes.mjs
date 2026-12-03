// Pure host list shared by the build configs, the node scripts and the browser runtime plugin.
// Index = port offset from FUNGLR_PORT_BASE (contracts/workspace-and-ports.md).
export const HOSTS = [
  'shell',
  'mfe_entry',
  'mfe_compose',
  'mfe_posts',
  'mfe_engage',
  'mfe_profiles',
  'mfe_feed',
];

export const REMOTE_NAMES = HOSTS.slice(1);

export function offsetOf(name) {
  return HOSTS.indexOf(name);
}
