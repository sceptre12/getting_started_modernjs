import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentProps, ComponentType } from 'react';
import { describe, expect, it } from 'vitest';

/**
 * Typecheck-only: every module of contracts/mfe-interfaces.md must resolve from
 * remotes.d.ts with no remote built. A missing declaration or a changed prop type
 * fails `tsc --noEmit` (the package typecheck the gate runs) on the lines below.
 */
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Expect<T extends true> = T;
type Default<M extends { default: unknown }> = M['default'];

type PostIdProps = { postId: string };

type PageModules = [
  typeof import('mfe_entry/Home'),
  typeof import('mfe_entry/About'),
  typeof import('mfe_entry/Contact'),
  typeof import('mfe_entry/Signup'),
  typeof import('mfe_entry/Login'),
  typeof import('mfe_compose/ComposeText'),
  typeof import('mfe_compose/ComposeImage'),
  typeof import('mfe_compose/ComposeAudio'),
  typeof import('mfe_compose/ComposeBar'),
  typeof import('mfe_posts/PostPage'),
  typeof import('mfe_profiles/Profile'),
  typeof import('mfe_profiles/People'),
  typeof import('mfe_feed/Dashboard'),
];

type TakesNoProps<M> = M extends { default: ComponentType }
  ? [keyof ComponentProps<M['default']>] extends [never]
    ? true
    : false
  : false;
type PageChecks = Expect<Equal<TakesNoProps<PageModules[number]>, true>>;

export type RemoteTypeChecks = [
  PageChecks,
  Expect<
    Equal<
      ComponentProps<Default<typeof import('mfe_posts/PostCard')>>,
      { postId: string; rebloggedBy?: string }
    >
  >,
  Expect<
    Equal<
      ComponentProps<Default<typeof import('mfe_engage/CommentThread')>>,
      { postId: string; expanded: boolean }
    >
  >,
  Expect<
    Equal<
      ComponentProps<Default<typeof import('mfe_engage/LikeButton')>>,
      PostIdProps
    >
  >,
  Expect<
    Equal<
      ComponentProps<Default<typeof import('mfe_engage/ReblogButton')>>,
      PostIdProps
    >
  >,
  Expect<
    Equal<
      ComponentProps<Default<typeof import('mfe_engage/NotesCount')>>,
      PostIdProps
    >
  >,
  Expect<
    Equal<
      ComponentProps<Default<typeof import('mfe_profiles/FollowButton')>>,
      { userId: string }
    >
  >,
];

describe('remotes.d.ts', () => {
  it('declares exactly the 19 modules of the MFE contract', () => {
    const text = readFileSync(
      join(process.cwd(), 'src', 'remotes.d.ts'),
      'utf8',
    );
    const names = [...text.matchAll(/declare module '([^']+)'/g)].map(
      m => m[1],
    );
    expect(names.sort()).toEqual(
      [
        'mfe_entry/Home',
        'mfe_entry/About',
        'mfe_entry/Contact',
        'mfe_entry/Signup',
        'mfe_entry/Login',
        'mfe_compose/ComposeText',
        'mfe_compose/ComposeImage',
        'mfe_compose/ComposeAudio',
        'mfe_compose/ComposeBar',
        'mfe_posts/PostCard',
        'mfe_posts/PostPage',
        'mfe_engage/CommentThread',
        'mfe_engage/LikeButton',
        'mfe_engage/ReblogButton',
        'mfe_engage/NotesCount',
        'mfe_profiles/Profile',
        'mfe_profiles/People',
        'mfe_profiles/FollowButton',
        'mfe_feed/Dashboard',
      ].sort(),
    );
  });
});
