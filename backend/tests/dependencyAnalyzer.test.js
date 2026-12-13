const assert = require('node:assert/strict');
const test = require('node:test');
const { parseDependencies } = require('../services/dependencyParser');
const analyzeImpact = require('../services/impactAnalyzer');

test('parses JavaScript imports and re-exports but ignores comment and string text', () => {
  const source = `
    // import './commented.js';
    const example = "import './string.js'";
    import value from './value.js';
    export { value as renamed } from './named.js';
    export * from './all.js';
  `;

  assert.deepEqual(
    parseDependencies('src/main.js', source).map(({ specifier, kind }) => ({
      specifier,
      kind,
    })),
    [
      { specifier: './value.js', kind: 'import' },
      { specifier: './named.js', kind: 're-export' },
      { specifier: './all.js', kind: 're-export' },
    ],
  );
});

test('parses TypeScript and JSX/TSX imports', () => {
  assert.deepEqual(
    parseDependencies(
      'src/view.tsx',
      "import type { Props } from './types'; export { default } from './widget';",
    ).map(({ specifier, kind }) => ({ specifier, kind })),
    [
      { specifier: './types', kind: 'import' },
      { specifier: './widget', kind: 're-export' },
    ],
  );
});

test('builds the graph and explains direct and indirect impact paths', () => {
  const analysis = analyzeImpact({
    files: [
      { path: 'src/config.ts', content: 'export const mode = "safe";' },
      {
        path: 'src/app.ts',
        content: "import { mode } from './config'; console.log(mode);",
      },
      { path: 'src/dashboard.ts', content: "import './app';" },
      { path: 'src/package.ts', content: "import 'external-package';" },
      { path: 'src/missing.ts', content: "import './not-found';" },
    ],
    changedFiles: ['src/config.ts'],
  });

  assert.deepEqual(
    analysis.graph.edges.map(({ from, to }) => ({ from, to })),
    [
      { from: 'src/app.ts', to: 'src/config.ts' },
      { from: 'src/dashboard.ts', to: 'src/app.ts' },
    ],
  );
  assert.deepEqual(
    analysis.impactedFiles.map(({ path, impact, impactPath }) => ({
      path,
      impact,
      impactPath,
    })),
    [
      {
        path: 'src/app.ts',
        impact: 'direct',
        impactPath: ['src/config.ts', 'src/app.ts'],
      },
      {
        path: 'src/dashboard.ts',
        impact: 'indirect',
        impactPath: ['src/config.ts', 'src/app.ts', 'src/dashboard.ts'],
      },
    ],
  );
  assert.match(analysis.impactedFiles[0].reason, /imports src\/config\.ts/);
  assert.match(
    analysis.impactedFiles[1].reason,
    /src\/dashboard\.ts imports src\/app\.ts via '\.\/app', which imports src\/config\.ts via '\.\/config'/,
  );
  assert.deepEqual(analysis.unresolvedImports, [
    {
      from: 'src/missing.ts',
      specifier: './not-found',
      kind: 'import',
      line: 1,
    },
  ]);
});

test('resolves explicit extensions and index files', () => {
  const analysis = analyzeImpact({
    files: [
      { path: 'src/index.ts', content: "export * from './lib/index.ts';" },
      { path: 'src/lib/index.ts', content: "export * from './helpers';" },
      { path: 'src/lib/helpers.js', content: 'export const helper = true;' },
    ],
    changedFiles: ['src/lib/helpers.js'],
  });

  assert.deepEqual(
    analysis.graph.edges.map(({ from, to }) => ({ from, to })),
    [
      { from: 'src/index.ts', to: 'src/lib/index.ts' },
      { from: 'src/lib/index.ts', to: 'src/lib/helpers.js' },
    ],
  );
  assert.equal(analysis.impactedFiles.length, 2);
});

test('explains impacts caused by re-exports', () => {
  const analysis = analyzeImpact({
    files: [
      { path: 'src/entry.ts', content: "export * from './feature';" },
      { path: 'src/feature.ts', content: 'export const feature = true;' },
    ],
    changedFiles: ['src/feature.ts'],
  });

  assert.match(analysis.impactedFiles[0].reason, /src\/entry\.ts re-exports/);
});

test('handles cycles and more than one changed file without repeating impacts', () => {
  const analysis = analyzeImpact({
    files: [
      { path: 'a.ts', content: "import './b';" },
      { path: 'b.ts', content: "import './a';" },
      { path: 'c.ts', content: "import './a'; import './b';" },
    ],
    changedFiles: ['a.ts', 'b.ts'],
  });

  assert.equal(analysis.impactedFiles.filter(({ path }) => path === 'c.ts').length, 1);
  assert.deepEqual(analysis.impactedFiles.find(({ path }) => path === 'c.ts').affectedBy, [
    'a.ts',
    'b.ts',
  ]);
  assert.ok(analysis.impactedFiles.every(({ path }) => !['a.ts', 'b.ts'].includes(path)));
});

test('rejects unknown changed paths, duplicate paths, unsafe paths, and syntax errors', () => {
  assert.throws(
    () =>
      analyzeImpact({
        files: [{ path: 'src/a.ts', content: '' }],
        changedFiles: ['src/missing.ts'],
      }),
    { statusCode: 400, message: /not included/ },
  );

  assert.throws(
    () =>
      analyzeImpact({
        files: [
          { path: 'src/a.ts', content: '' },
          { path: 'src\\a.ts', content: '' },
        ],
        changedFiles: ['src/a.ts'],
      }),
    { statusCode: 400, message: /Duplicate/ },
  );

  assert.throws(
    () =>
      analyzeImpact({
        files: [{ path: '../outside.ts', content: '' }],
        changedFiles: ['../outside.ts'],
      }),
    { statusCode: 400, message: /cannot contain/ },
  );

  assert.throws(
    () =>
      analyzeImpact({
        files: [{ path: 'src/a.ts', content: 'import {' }],
        changedFiles: ['src/a.ts'],
      }),
    { statusCode: 400, message: /Could not parse/ },
  );
});
