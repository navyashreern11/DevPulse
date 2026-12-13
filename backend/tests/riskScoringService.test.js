const assert = require('node:assert/strict');
const test = require('node:test');
const {
  getRiskLevel,
  scoreAnalysis,
} = require('../services/riskScoringService');

const createAnalysis = ({
  changedFiles = ['src/changed.ts'],
  impactedFiles = [],
  unresolvedImports = [],
} = {}) => ({
  changedFiles,
  impactedFiles,
  unresolvedImports,
});

const createImpactedFile = (path, changedFile, depth) => ({
  path,
  impact: depth === 1 ? 'direct' : 'indirect',
  impactPath: [
    changedFile,
    ...Array.from({ length: depth - 1 }, (_, index) => `src/step-${index}.ts`),
    path,
  ],
});

test('calculates each score factor and explains its contribution', () => {
  const result = scoreAnalysis(
    createAnalysis({
      impactedFiles: [
        createImpactedFile('src/direct.ts', 'src/changed.ts', 1),
        createImpactedFile('src/indirect.ts', 'src/changed.ts', 2),
      ],
      unresolvedImports: [{ from: 'src/changed.ts', specifier: './missing' }],
    }),
  );

  assert.equal(result.riskAssessment.score, 40);
  assert.equal(result.riskAssessment.level, 'Medium');
  assert.deepEqual(
    result.riskAssessment.factors.map(({ name, score }) => ({ name, score })),
    [
      { name: 'directlyImpactedFiles', score: 20 },
      { name: 'indirectlyImpactedFiles', score: 8 },
      { name: 'impactDepth', score: 5 },
      { name: 'unresolvedRelativeImports', score: 7 },
    ],
  );
  assert.match(
    result.riskAssessment.factors[0].explanation,
    /1 directly impacted file x 20 points = 20/,
  );
  assert.match(
    result.riskAssessment.explanation,
    /Risk score 40 is Medium \(25-49\)/,
  );
});

test('caps individual factors and total score at 100', () => {
  const directFiles = Array.from({ length: 5 }, (_, index) =>
    createImpactedFile(`src/direct-${index}.ts`, 'src/changed.ts', 1),
  );
  const indirectFiles = Array.from({ length: 5 }, (_, index) =>
    createImpactedFile(`src/indirect-${index}.ts`, 'src/changed.ts', 4),
  );
  const unresolvedImports = Array.from({ length: 5 }, (_, index) => ({
    from: `src/file-${index}.ts`,
    specifier: `./missing-${index}`,
  }));
  const result = scoreAnalysis(
    createAnalysis({
      impactedFiles: [...directFiles, ...indirectFiles],
      unresolvedImports,
    }),
  );

  assert.equal(result.riskAssessment.score, 100);
  assert.equal(result.riskAssessment.level, 'Critical');
  assert.deepEqual(
    result.riskAssessment.factors.map(({ score }) => score),
    [40, 24, 15, 21],
  );
  assert.match(result.riskAssessment.factors[0].explanation, /capped at 40/);
});

test('assigns every documented risk level at its boundaries', () => {
  assert.equal(getRiskLevel(0), 'Low');
  assert.equal(getRiskLevel(24), 'Low');
  assert.equal(getRiskLevel(25), 'Medium');
  assert.equal(getRiskLevel(49), 'Medium');
  assert.equal(getRiskLevel(50), 'High');
  assert.equal(getRiskLevel(74), 'High');
  assert.equal(getRiskLevel(75), 'Critical');
  assert.equal(getRiskLevel(100), 'Critical');
});

test('uses the deepest alternate impact path when scoring depth', () => {
  const impactedFile = createImpactedFile(
    'src/shared.ts',
    'src/changed.ts',
    1,
  );
  impactedFile.reasons = [
    {
      changedFile: 'src/changed.ts',
      impactPath: [
        'src/changed.ts',
        'src/first.ts',
        'src/second.ts',
        'src/shared.ts',
      ],
      reason: 'alternate dependency path',
    },
  ];

  const result = scoreAnalysis(
    createAnalysis({ impactedFiles: [impactedFile] }),
  );

  assert.equal(result.riskAssessment.factors[2].maximumDepth, 3);
  assert.equal(result.riskAssessment.factors[2].score, 10);
});

test('builds a testing checklist from changed, impacted, and unresolved files', () => {
  const result = scoreAnalysis(
    createAnalysis({
      impactedFiles: [
        createImpactedFile('src/direct.ts', 'src/changed.ts', 1),
        createImpactedFile('src/indirect.ts', 'src/changed.ts', 2),
      ],
      unresolvedImports: [
        { from: 'src/indirect.ts', specifier: './missing', line: 4 },
      ],
    }),
  );

  assert.deepEqual(result.testingChecklist, [
    { title: 'Test the changed files', files: ['src/changed.ts'] },
    {
      title: 'Run regression tests for direct impacts',
      files: ['src/direct.ts'],
    },
    {
      title: 'Run integration tests for indirect impacts',
      files: ['src/indirect.ts'],
    },
    {
      title: 'Resolve or verify unresolved relative imports',
      imports: [
        { from: 'src/indirect.ts', specifier: './missing', line: 4 },
      ],
    },
  ]);
});

test('handles a valid analysis with no impact or unresolved imports as Low risk', () => {
  const result = scoreAnalysis(createAnalysis());

  assert.equal(result.riskAssessment.score, 0);
  assert.equal(result.riskAssessment.level, 'Low');
  assert.deepEqual(result.testingChecklist, [
    { title: 'Test the changed files', files: ['src/changed.ts'] },
  ]);
});

test('rejects invalid analysis shapes and impact paths with a client error', () => {
  assert.throws(() => scoreAnalysis(null), {
    statusCode: 400,
    message: /must be an object/,
  });
  assert.throws(
    () => scoreAnalysis(createAnalysis({ changedFiles: [] })),
    { statusCode: 400, message: /at least one changed file/ },
  );
  assert.throws(
    () =>
      scoreAnalysis(
        createAnalysis({ impactedFiles: [{ path: 'src/child.ts' }] }),
      ),
    { statusCode: 400, message: /Invalid impact path/ },
  );
  assert.throws(() => getRiskLevel(101), {
    statusCode: 400,
    message: /integer from 0 to 100/,
  });
});
