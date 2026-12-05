// Spec guard (TC-6, brief 5.7): rejects banned tokens in an e2e spec.
// CLI: node e2e/support/e2e-guard.mjs <spec>...
// Exit 0 and one `OK <n> file(s)` line when every file is clean; exit 1 with one
// `<file>:<line>: <token>` line per hit; exit 2 on a usage or read error.
// Assertion content (a `test(` body with no `expect(`) is checked by review only.
import { readFileSync } from 'node:fs';

export const BANNED = [
  { token: 'dispatchEvent', pattern: /dispatchEvent/ },
  { token: 'force: true', pattern: /force\s*:\s*true/ },
  { token: '.only', pattern: /\.only\b/ },
  { token: '.skip', pattern: /\.skip\b/ },
];

// Replaces comments with spaces, keeping newlines so line numbers stay right.
// String and template contents are kept: a token inside page JS is still a hit.
export function stripComments(source) {
  let out = '';
  let i = 0;
  let quote = null;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < source.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      i += 1;
    } else if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') {
        out += ' ';
        i += 1;
      }
    } else if (ch === '/' && next === '*') {
      while (
        i < source.length &&
        !(source[i] === '*' && source[i + 1] === '/')
      ) {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      out += '  ';
      i += 2;
    } else {
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
      }
      out += ch;
      i += 1;
    }
  }
  return out;
}

// Returns [{ line, token }] for every banned token in `source`.
export function findViolations(source) {
  const hits = [];
  stripComments(source)
    .split('\n')
    .forEach((text, index) => {
      BANNED.forEach(({ token, pattern }) => {
        if (pattern.test(text)) {
          hits.push({ line: index + 1, token });
        }
      });
    });
  return hits;
}

// Runs the CLI logic; returns { code, lines } so tests need no process.
export function runGuard(files, read = file => readFileSync(file, 'utf8')) {
  if (files.length === 0) {
    return { code: 2, lines: ['usage: e2e-guard.mjs <spec>...'] };
  }
  const lines = [];
  for (const file of files) {
    let source;
    try {
      source = read(file);
    } catch (error) {
      return { code: 2, lines: [`cannot read ${file}: ${error.message}`] };
    }
    findViolations(source).forEach(({ line, token }) => {
      lines.push(`${file}:${line}: ${token}`);
    });
  }
  if (lines.length > 0) {
    return { code: 1, lines };
  }
  return { code: 0, lines: [`OK ${files.length} file(s)`] };
}

const invokedDirectly =
  typeof process.argv[1] === 'string' &&
  process.argv[1].endsWith('e2e-guard.mjs');

if (invokedDirectly) {
  const { code, lines } = runGuard(process.argv.slice(2));
  const write = code === 0 ? console.log : console.error;
  lines.forEach(line => write(line));
  process.exitCode = code;
}
