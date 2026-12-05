import { spawnSync } from 'child_process';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { findViolations, runGuard } from './e2e-guard';

const root = join(__dirname, '..', '..');
const cli = join(__dirname, 'e2e-guard.mjs');
const fixtures = join(__dirname, 'fixtures');

function guard(...files: string[]) {
  return spawnSync(process.execPath, [cli, ...files], {
    cwd: root,
    encoding: 'utf8',
  });
}

describe('e2e-guard', () => {
  it.each([
    ['dispatch-event.fixture.txt', 'dispatchEvent'],
    ['force-true.fixture.txt', 'force: true'],
    ['only.fixture.txt', '.only'],
    ['skip.fixture.txt', '.skip'],
  ])('exits non-zero for %s and names the token and line', (file, token) => {
    const result = guard(join(fixtures, file));
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      new RegExp(`${file}:\\d+: ${token.replace('.', '\\.')}`),
    );
  });

  it('exits 0 with one OK line for the clean fixture spec', () => {
    const result = guard(join(fixtures, 'clean.spec.ts'));
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('OK 1 file(s)');
  });

  it('ignores banned tokens that sit only in comments', () => {
    const result = guard(join(fixtures, 'comment-only.fixture.txt'));
    expect(result.status).toBe(0);
  });

  it('exits 2 without a file and for an unreadable file', () => {
    expect(guard().status).toBe(2);
    expect(guard(join(fixtures, 'missing.spec.ts')).status).toBe(2);
  });

  it('reports line numbers and keeps tokens inside strings', () => {
    expect(
      findViolations('a\n// force: true\nx.evaluate("e.dispatchEvent(1)")'),
    ).toEqual([{ line: 3, token: 'dispatchEvent' }]);
    expect(runGuard(['a.ts'], () => 'test.only("1 x")').code).toBe(1);
  });
});
