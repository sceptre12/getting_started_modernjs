// Changed-spec selection for desk-e2e (owner R203): the e2e/*.spec.ts files
// changed against the merge base with ab2/team-a; none changed, or no merge
// base, means all specs (empty list = run the whole suite).
const SPEC = /^e2e\/[^/]+\.spec\.ts$/;

export function selectSpecs(changedFiles) {
  const files = changedFiles.filter(file => SPEC.test(file)).sort();
  return files.length > 0
    ? { mode: 'changed', files }
    : { mode: 'all', files: [] };
}

// `runGit(args)` returns trimmed stdout or throws; injected so tests need no repo.
export function changedSpecs(runGit, base = 'ab2/team-a') {
  let mergeBase;
  try {
    mergeBase = runGit(['merge-base', 'HEAD', base]);
  } catch {
    return { mode: 'all', files: [] };
  }
  if (!mergeBase) {
    return { mode: 'all', files: [] };
  }
  try {
    const out = runGit(['diff', '--name-only', mergeBase, 'HEAD', '--', 'e2e']);
    return selectSpecs(out.split('\n').filter(Boolean));
  } catch {
    return { mode: 'all', files: [] };
  }
}
