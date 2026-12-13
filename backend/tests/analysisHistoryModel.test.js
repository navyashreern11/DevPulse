const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const connectDB = require('../config/db');
const AnalysisHistory = require('../models/AnalysisHistory');

const validAnalysis = {
  changedFiles: ['src/app.ts'],
  graph: {
    nodes: [{ path: 'src/app.ts' }],
    edges: [],
  },
  impactedFiles: [],
  unresolvedImports: [],
  riskAssessment: {
    score: 0,
    level: 'Low',
    range: '0-24',
    explanation: 'Risk score 0 is Low (0-24).',
    factors: [],
  },
  testingChecklist: [{ title: 'Test the changed files', files: ['src/app.ts'] }],
};

test('validates analysis history fields and timestamps without a database connection', async () => {
  const history = new AnalysisHistory(validAnalysis);

  await assert.doesNotReject(history.validate());
  assert.equal(AnalysisHistory.schema.options.collection, 'analysisHistory');
  assert.equal(AnalysisHistory.schema.options.timestamps, true);
});

test('requires core analysis fields', async () => {
  const history = new AnalysisHistory({});

  await assert.rejects(history.validate(), mongoose.Error.ValidationError);
});

test('strict schema omits source-code content', () => {
  const history = new AnalysisHistory({
    ...validAnalysis,
    sourceCode: 'secret source text',
    files: [{ path: 'src/app.ts', content: 'secret source text' }],
  });
  const storedDocument = history.toObject();

  assert.equal(storedDocument.sourceCode, undefined);
  assert.equal(storedDocument.files, undefined);
  assert.equal(JSON.stringify(storedDocument).includes('secret source text'), false);
});

test('MongoDB connection explicitly selects devpulse', async (t) => {
  let connectArguments;
  t.mock.method(mongoose, 'connect', async (...args) => {
    connectArguments = args;
    return mongoose;
  });

  const previousUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/smart_parking';

  try {
    await connectDB();
  } finally {
    if (previousUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = previousUri;
    }
  }

  assert.equal(connectArguments[1].dbName, 'devpulse');
});
