const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../app');
const AnalysisHistory = require('../models/AnalysisHistory');

const server = app.listen(0);

const getServerPort = async () => {
  if (!server.listening) {
    await once(server, 'listening');
  }

  return server.address().port;
};

test('analysis endpoint returns graph and impact explanations', async (t) => {
  let savedAnalysis;
  t.mock.method(AnalysisHistory, 'create', async (document) => {
    savedAnalysis = document;
    return document;
  });

  const port = await getServerPort();

  const response = await fetch(`http://127.0.0.1:${port}/api/analyze/impact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      files: [
        { path: 'src/config.ts', content: 'export const setting = true;' },
        { path: 'src/app.ts', content: "import './config';" },
      ],
      changedFiles: ['src/config.ts'],
    }),
  });

  assert.equal(response.status, 200);
  const result = await response.json();
  assert.ok(result.graph);
  assert.deepEqual(result.changedFiles, ['src/config.ts']);
  assert.equal(result.graph.edges[0].from, 'src/app.ts');
  assert.equal(result.graph.edges[0].to, 'src/config.ts');
  assert.equal(result.impactedFiles[0].impact, 'direct');
  assert.match(result.impactedFiles[0].reason, /imports src\/config\.ts/);
  assert.equal(result.riskAssessment.score, 20);
  assert.equal(result.riskAssessment.level, 'Low');
  assert.equal(result.unresolvedImports.length, 0);
  assert.deepEqual(result.testingChecklist[0].files, ['src/config.ts']);
  assert.deepEqual(Object.keys(savedAnalysis).sort(), [
    'changedFiles',
    'graph',
    'impactedFiles',
    'riskAssessment',
    'testingChecklist',
    'unresolvedImports',
  ]);
  assert.equal(
    JSON.stringify(savedAnalysis).includes('export const setting = true;'),
    false,
  );
});

test('analysis endpoint returns a safe server error if history persistence fails', async (t) => {
  t.mock.method(AnalysisHistory, 'create', async () => {
    throw new Error('Database connection details should not be returned.');
  });
  t.mock.method(console, 'error', () => {});

  const port = await getServerPort();
  const response = await fetch(`http://127.0.0.1:${port}/api/analyze/impact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      files: [{ path: 'src/config.ts', content: 'export const setting = true;' }],
      changedFiles: ['src/config.ts'],
    }),
  });

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    message: 'Unable to save analysis history.',
  });
});

test('analysis endpoint returns a useful 400 for invalid requests', async () => {
  const port = await getServerPort();
  const response = await fetch(`http://127.0.0.1:${port}/api/analyze/impact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files: [], changedFiles: [] }),
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /files must be a non-empty array/);
});

test('malformed JSON is handled as a client error', async () => {
  const port = await getServerPort();
  const response = await fetch(`http://127.0.0.1:${port}/api/analyze/impact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"files":',
  });

  assert.equal(response.status, 400);
  assert.ok((await response.json()).message);
});

test.after(async () => {
  if (server.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
});
