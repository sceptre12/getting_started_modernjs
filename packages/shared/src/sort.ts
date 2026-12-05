// DM-13 orderings. Ties break by id as a plain string compare.

function compareIds(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

export function newestFirst<T extends { id: string }>(
  rows: T[],
  timeOf: (row: T) => number,
): T[] {
  return rows
    .slice()
    .sort((a, b) => timeOf(b) - timeOf(a) || compareIds(b.id, a.id));
}

export function oldestFirst<T extends { id: string }>(
  rows: T[],
  timeOf: (row: T) => number,
): T[] {
  return rows
    .slice()
    .sort((a, b) => timeOf(a) - timeOf(b) || compareIds(a.id, b.id));
}
