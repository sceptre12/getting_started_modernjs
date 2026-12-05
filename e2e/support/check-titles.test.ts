import { spawnSync } from 'child_process';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { checkTitles, testTitles } from './check-titles.mjs';

const root = join(__dirname, '..', '..');

describe('check-titles', () => {
  const source = [
    "test('1 first', async () => {});",
    'test("2 second", async () => {});',
    "test.describe('group', () => { test(`3 third`, async () => {}); });",
  ].join('\n');

  it('lists the test( titles only', () => {
    expect(testTitles(source)).toEqual(['1 first', '2 second', '3 third']);
  });

  it('passes when the numbers cover from..to', () => {
    expect(checkTitles(source, 1, 3)).toEqual({ ok: true, problems: [] });
  });

  it('reports missing and extra item numbers', () => {
    const { ok, problems } = checkTitles(source, 2, 5);
    expect(ok).toBe(false);
    expect(problems).toEqual([
      'extra item number 1 (outside 2..5): 1 first',
      'missing item number 4',
      'missing item number 5',
    ]);
  });

  it('reports a title that does not start with a number', () => {
    expect(
      checkTitles("test('deep link', () => {});\ntest('7x', () => {});", 7, 7)
        .problems,
    ).toEqual([
      'title does not start with an item number: deep link',
      'title does not start with an item number: 7x',
      'missing item number 7',
    ]);
  });

  it('prints OK and exits 0 for the clean fixture spec, 1 on a gap', () => {
    const spec = join(__dirname, 'fixtures', 'clean.spec.ts');
    const cli = join(__dirname, 'check-titles.mjs');
    const run = (...args: string[]) =>
      spawnSync(process.execPath, [cli, spec, ...args], {
        cwd: root,
        encoding: 'utf8',
      });
    const ok = run('1', '1');
    expect(ok.status).toBe(0);
    expect(ok.stdout.trim()).toBe('OK');
    const gap = run('1', '2');
    expect(gap.status).toBe(1);
    expect(gap.stderr).toContain('missing item number 2');
  });
});
