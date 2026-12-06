// Scenario 4 (architecture OD-1): proves in Chromium that the host mounts a
// remote loaded from that remote's own port. Run by the desk only (the
// executor never starts Chromium, facts.md:57); it starts no server: the app
// is already served at FUNGLR_BASE_URL (default http://localhost:41090) and the
// remotes on FUNGLR_SERVE_PORT_BASE (default 41090). Prints one `PASS` or
// `FAIL <n>` line on stdout, details on stderr.
import { chromium } from '@playwright/test';

import { remotePort, resolveBases } from './lib/stack-config.mjs';

const bases = resolveBases();
const baseUrl =
  process.env.FUNGLR_BASE_URL ?? `http://localhost:${bases.serve}`;
const authEntry = `http://localhost:${remotePort(
  bases,
  'auth',
)}/static/remoteEntry.js`;
const FAILURE_TEXT = 'This section failed to load';
const WAIT_MS = 15000;
const MAX_LOG_CHARS = 300;
const LOGIN_FORM_NAME = 'Log in';
const SHARE_KEYS = ['react', 'react-dom', '@modern-js/runtime/router'];

let failures = 0;
async function check(label, run) {
  try {
    await run();
    process.stderr.write(`ok   ${label}\n`);
  } catch (error) {
    failures += 1;
    process.stderr.write(
      `FAIL ${label}: ${String(error.message).split('\n')[0]}\n`,
    );
  }
}

// One diagnostic line per browser console error/warning or failed request.
function logLine(prefix, text) {
  process.stderr.write(`${prefix} ${String(text).slice(0, MAX_LOG_CHARS)}\n`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// Log-only: one line per shared key from the host instance's default share
// scope. Never fails a check (the runtime shape is read from source, not a page).
async function logShareScope(page) {
  try {
    const lines = await page.evaluate(keys => {
      const instances = globalThis.__FEDERATION__?.__INSTANCES__ ?? [];
      const host =
        instances.find(item => item.name === 'shell') ?? instances[0];
      const scope = host?.shareScopeMap?.default ?? {};
      const out = [];
      for (const key of keys) {
        const versions = scope[key] ?? {};
        for (const version of Object.keys(versions)) {
          const entry = versions[version];
          out.push(
            `share: ${key} version=${version} from=${
              entry?.from
            } loaded=${Boolean(entry?.loaded)}`,
          );
        }
        if (Object.keys(versions).length === 0) {
          out.push(`share: ${key} version=none from=none loaded=false`);
        }
      }
      return out;
    }, SHARE_KEYS);
    for (const line of lines) {
      process.stderr.write(`${line}\n`);
    }
  } catch (error) {
    logLine('share: unreadable', error.message);
  }
}

async function openPage(browser, { blockAuth }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const seen = { pageErrors: [], authEntryStatus: null };
  page.on('pageerror', error => seen.pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || message.type() === 'warning') {
      logLine('console:', `${message.type()}: ${message.text()}`);
    }
  });
  page.on('requestfailed', request => {
    logLine(
      'requestfailed:',
      `${request.url()} ${request.failure()?.errorText ?? ''}`,
    );
  });
  page.on('response', response => {
    if (response.url() === authEntry) {
      seen.authEntryStatus = response.status();
    }
  });
  if (blockAuth) {
    // A stopped mfe_auth: the remote entry cannot be fetched.
    await page.route(authEntry, route => route.abort('connectionrefused'));
  }
  return { context, page, seen };
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const route of ['/', '/login']) {
      await check(
        `${route} loads the host and fetches auth from its own port`,
        async () => {
          const { context, page, seen } = await openPage(browser, {
            blockAuth: false,
          });
          try {
            const response = await page.goto(`${baseUrl}${route}`);
            assert(response?.status() === 200, `status ${response?.status()}`);
            await page.waitForLoadState('networkidle', { timeout: WAIT_MS });
            await logShareScope(page);
            assert(
              seen.authEntryStatus === 200,
              `auth remote entry status ${seen.authEntryStatus}`,
            );
            assert(
              seen.pageErrors.length === 0,
              `page error: ${seen.pageErrors[0]}`,
            );
            const failed = await page.getByText(FAILURE_TEXT).count();
            assert(
              failed === 0,
              `"${FAILURE_TEXT}" is shown with every remote up`,
            );
            if (route === '/login') {
              // Throws on timeout: the check fails if the form never appears.
              await page
                .getByRole('form', { name: LOGIN_FORM_NAME })
                .waitFor({ state: 'visible', timeout: WAIT_MS });
            }
          } finally {
            await context.close();
          }
        },
      );
    }
    await check(
      'a stopped mfe_auth keeps /login in place: AN-5 text, nav, footer',
      async () => {
        const { context, page } = await openPage(browser, { blockAuth: true });
        try {
          await page.goto(`${baseUrl}/login`);
          await logShareScope(page);
          await page
            .getByText(FAILURE_TEXT)
            .first()
            .waitFor({ timeout: WAIT_MS });
          await page
            .getByRole('navigation')
            .first()
            .waitFor({ timeout: WAIT_MS });
          await page
            .getByRole('contentinfo')
            .first()
            .waitFor({ timeout: WAIT_MS });
        } finally {
          await context.close();
        }
      },
    );
  } finally {
    await browser.close();
  }
}

main()
  .catch(error => {
    failures += 1;
    process.stderr.write(`browser-mount-check error: ${error.message}\n`);
  })
  .finally(() => {
    process.stdout.write(failures === 0 ? 'PASS\n' : `FAIL ${failures}\n`);
    process.exitCode = failures === 0 ? 0 : 1;
  });
