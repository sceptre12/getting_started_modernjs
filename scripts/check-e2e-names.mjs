// Checks the shape of the e2e suite from `playwright test --list`:
//   - every test is top-level (no describe segment in its title path),
//   - every test name matches ^\d{1,2}\b (starts with its behaviour number)
//     and that number is 1-35 (00 and 36 are refused),
//   - unless --format-only: every number 1-35 starts at least one name.
// A spec that fails to compile is a clean FAIL line, not a stack trace.
// Usage: node scripts/check-e2e-names.mjs [--format-only]
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const formatOnly = process.argv.includes('--format-only');
const NAME = /^\d{1,2}\b/;
const FIRST = 1;
const LAST = 35;
const MAX_OUTPUT_BYTES = 67108864;

// Returns { report } on success or { problems } when playwright cannot list.
function listTests() {
  const bin = join(root, 'node_modules', '.bin', 'playwright');
  let out;
  try {
    out = execFileSync(bin, ['test', '--list', '--reporter=json'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: MAX_OUTPUT_BYTES,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    // Playwright prints its JSON report (with `errors`) even when it fails.
    let reasons;
    try {
      reasons = (JSON.parse(String(error.stdout)).errors ?? []).map(
        e => e.message,
      );
    } catch {
      reasons = [String(error.stderr ?? '').trim()].filter(Boolean);
    }
    return {
      problems: [
        `playwright could not list the tests (exit ${
          error.status ?? 'unknown'
        })`,
        ...reasons.map(r => `playwright error: ${r}`),
      ],
    };
  }
  try {
    return { report: JSON.parse(out) };
  } catch {
    return { problems: ['playwright --list did not print JSON'] };
  }
}

// Each top-level suite is a file; a nested suite under it is a describe.
function collect(report) {
  const tests = [];
  const walk = (suite, depth, file) => {
    for (const spec of suite.specs ?? []) {
      tests.push({ title: spec.title, file, describeDepth: depth });
    }
    for (const child of suite.suites ?? []) {
      walk(child, depth + 1, file);
    }
  };
  for (const fileSuite of report.suites ?? []) {
    walk(fileSuite, 0, fileSuite.file ?? fileSuite.title);
  }
  return tests;
}

const listed = listTests();
const errors = [...(listed.problems ?? [])];
const tests = listed.report ? collect(listed.report) : [];
const covered = new Set();

if (listed.report) {
  for (const e of listed.report.errors ?? []) {
    errors.push(`playwright error: ${e.message}`);
  }
  for (const t of tests) {
    if (t.describeDepth > 0) {
      errors.push(
        `${t.file}: "${t.title}" is inside a describe (must be top-level)`,
      );
    }
    if (!NAME.test(t.title)) {
      errors.push(
        `${t.file}: "${t.title}" does not start with a 1-2 digit number`,
      );
      continue;
    }
    const n = Number.parseInt(t.title, 10);
    if (n < FIRST || n > LAST) {
      errors.push(
        `${t.file}: "${t.title}" starts with ${n}, outside ${FIRST}-${LAST}`,
      );
    } else {
      covered.add(n);
    }
  }
  if (tests.length === 0) {
    errors.push('no tests found');
  }
  if (!formatOnly) {
    for (let n = FIRST; n <= LAST; n += 1) {
      if (!covered.has(n)) {
        errors.push(`no test name starts with ${n}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  console.error(`check-e2e-names: FAIL (${errors.length} problem(s))`);
  process.exitCode = 1;
} else {
  console.log(
    `check-e2e-names: OK (${tests.length} tests, numbers covered: ${[...covered]
      .sort((a, b) => a - b)
      .join(',')}${formatOnly ? '; format only' : ''})`,
  );
}
