import type { PostKind } from '@funglr/shared';

// Compose paths (contracts/routes.md) and the post-save destination.
export const COMPOSE_PATHS: Record<PostKind, string> = {
  text: '/compose/text',
  image: '/compose/image',
  audio: '/compose/audio',
};

export const DASHBOARD_PATH = '/dashboard';

export function kindForPath(pathname: string): PostKind | null {
  const trimmed =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;
  const kinds: PostKind[] = ['text', 'image', 'audio'];
  for (const kind of kinds) {
    if (COMPOSE_PATHS[kind] === trimmed) {
      return kind;
    }
  }
  return null;
}
