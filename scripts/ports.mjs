// Team B port map (42000-42099 only). Source of truth for serve.mjs,
// playwright.config.ts and every package's modern.config.ts.
export const MFES = [
  'welcome',
  'compose',
  'posts',
  'comments',
  'people',
  'feed',
];

export const PORTS = {
  composed: 42000,
  dev: {
    shell: 42010,
    'mfe-welcome': 42011,
    'mfe-compose': 42012,
    'mfe-posts': 42013,
    'mfe-comments': 42014,
    'mfe-people': 42015,
    'mfe-feed': 42016,
  },
  standalone: {
    'mfe-welcome': 42021,
    'mfe-compose': 42022,
    'mfe-posts': 42023,
    'mfe-comments': 42024,
    'mfe-people': 42025,
    'mfe-feed': 42026,
  },
};
