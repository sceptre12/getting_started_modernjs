import type { Page } from '@playwright/test';

type SharedModule = Record<string, (...args: never[]) => unknown>;

/**
 * Setup-only seeding: calls a repository function of `@funglr/shared` in page context, on the one
 * instance the shell shares with every remote (read from the federation share scope; the bundles
 * carry no test hook). The page must have loaded a federated app first (any shell route).
 */
export async function callShared<T>(
  page: Page,
  fn: string,
  ...args: unknown[]
): Promise<T> {
  return page.evaluate(
    async ([name, params]) => {
      const federation = (
        globalThis as unknown as {
          __FEDERATION__?: {
            __INSTANCES__?: Array<{
              shareScopeMap?: Record<
                string,
                Record<
                  string,
                  Record<string, { get?: () => Promise<() => unknown> }>
                >
              >;
            }>;
          };
        }
      ).__FEDERATION__;
      const versions = (federation?.__INSTANCES__ ?? [])
        .map(instance => instance.shareScopeMap?.default?.['@funglr/shared'])
        .find(entry => entry !== undefined);
      const loader = Object.values(versions ?? {})
        .map(entry => entry.get)
        .find(get => typeof get === 'function');
      if (!loader) {
        throw new Error('@funglr/shared is not in the federation share scope');
      }
      const shared = (await loader())() as SharedModule;
      const target = shared[name];
      if (typeof target !== 'function') {
        throw new Error(`@funglr/shared has no function ${String(name)}`);
      }
      return await target(...(params as never[]));
    },
    [fn, args] as const,
  ) as Promise<T>;
}
