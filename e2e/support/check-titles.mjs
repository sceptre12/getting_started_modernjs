// Title checker (TC-6, brief 5.7): node e2e/support/check-titles.mjs <spec> <from> <to>
// Every `test(` title must match ^\d{1,2}\b and the numbers must cover from..to.
// Exit 0 and one `OK` line; exit 1 naming bad titles, missing and extra numbers.
import { readFileSync } from 'node:fs';

const TEST_TITLE = /(?:^|[^\w.$])test\(\s*(['"`])((?:\\.|(?!\1).)*)\1/gm;
const NUMBERED = /^(\d{1,2})\b/;

export function testTitles(source) {
  const titles = [];
  for (const match of source.matchAll(TEST_TITLE)) {
    titles.push(match[2]);
  }
  return titles;
}

// Returns { ok, problems } for the numbers from..to (inclusive).
export function checkTitles(source, from, to) {
  const problems = [];
  const seen = new Set();
  const titles = testTitles(source);
  titles.forEach(title => {
    const match = NUMBERED.exec(title);
    if (!match) {
      problems.push(`title does not start with an item number: ${title}`);
      return;
    }
    const number = Number(match[1]);
    seen.add(number);
    if (number < from || number > to) {
      problems.push(
        `extra item number ${number} (outside ${from}..${to}): ${title}`,
      );
    }
  });
  for (let n = from; n <= to; n += 1) {
    if (!seen.has(n)) {
      problems.push(`missing item number ${n}`);
    }
  }
  return { ok: problems.length === 0, problems };
}

export function runCheck(args, read = file => readFileSync(file, 'utf8')) {
  const [file, fromText, toText] = args;
  const from = Number(fromText);
  const to = Number(toText);
  if (!file || !Number.isInteger(from) || !Number.isInteger(to) || from > to) {
    return { code: 2, lines: ['usage: check-titles.mjs <spec> <from> <to>'] };
  }
  let source;
  try {
    source = read(file);
  } catch (error) {
    return { code: 2, lines: [`cannot read ${file}: ${error.message}`] };
  }
  const { ok, problems } = checkTitles(source, from, to);
  return ok ? { code: 0, lines: ['OK'] } : { code: 1, lines: problems };
}

const invokedDirectly =
  typeof process.argv[1] === 'string' &&
  process.argv[1].endsWith('check-titles.mjs');

if (invokedDirectly) {
  const { code, lines } = runCheck(process.argv.slice(2));
  const write = code === 0 ? console.log : console.error;
  lines.forEach(line => write(line));
  process.exitCode = code;
}
