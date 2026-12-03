import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { shared } from '../federation-shared';

// The `shared` block is inlined in each of the 7 federation configs (D26).
// This test parses every config with the TypeScript parser and evaluates its
// `shared` object literal, so formatting, quoting and comments do not matter,
// and checks it equals the reference copy in federation-shared.ts.
const packagesDir = path.resolve(__dirname, '../..');
const configs = [
  'shell',
  ...['welcome', 'compose', 'posts', 'comments', 'people', 'feed'].map(
    n => `mfe-${n}`,
  ),
].map(pkg => path.join(packagesDir, pkg, 'module-federation.config.ts'));

function propName(name: ts.PropertyName): string {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) {
    return name.text;
  }
  throw new Error(`unsupported key: ${name.getText()}`);
}

// Only plain literals are accepted: a reference, spread or call fails the test.
function literal(node: ts.Expression): unknown {
  if (ts.isObjectLiteralExpression(node)) {
    const out: Record<string, unknown> = {};
    for (const p of node.properties) {
      if (!ts.isPropertyAssignment(p)) {
        throw new Error(`not a plain property: ${p.getText()}`);
      }
      out[propName(p.name)] = literal(p.initializer);
    }
    return out;
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) {
    return true;
  }
  if (node.kind === ts.SyntaxKind.FalseKeyword) {
    return false;
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }
  throw new Error(`not a literal: ${node.getText()}`);
}

function sharedBlock(file: string, text = fs.readFileSync(file, 'utf8')) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const found: ts.PropertyAssignment[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isPropertyAssignment(node) &&
      !ts.isComputedPropertyName(node.name) &&
      propName(node.name) === 'shared'
    ) {
      found.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (found.length !== 1) {
    throw new Error(
      `expected one "shared: {...}" in ${file}, found ${found.length}`,
    );
  }
  return literal(found[0].initializer);
}

describe('federation shared block', () => {
  it('is react, react-dom and the router, all singletons', () => {
    expect(shared).toEqual({
      react: { singleton: true },
      'react-dom': { singleton: true },
      '@modern-js/runtime/router': { singleton: true },
    });
  });

  it.each(configs)('%s inlines exactly the reference block', file => {
    expect(fs.existsSync(file)).toBe(true);
    expect(sharedBlock(file)).toEqual(shared);
  });

  it('sees through formatting but not through drift', () => {
    const reformatted =
      "export default {\n  shared: { 'react': {singleton: true}, \"react-dom\": { singleton : true }, // note\n '@modern-js/runtime/router': { singleton: true } } };\n";
    expect(sharedBlock('reformatted.ts', reformatted)).toEqual(shared);
    const drifted =
      "export default { shared: { react: { singleton: false }, 'react-dom': { singleton: true } } };\n";
    expect(sharedBlock('drifted.ts', drifted)).not.toEqual(shared);
    expect(() =>
      sharedBlock('reference.ts', 'export default { shared };\n'),
    ).toThrow();
  });
});
