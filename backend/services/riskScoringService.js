const RISK_RANGES = {
  low: { label: 'Low', min: 0, max: 24 },
  medium: { label: 'Medium', min: 25, max: 49 },
  high: { label: 'High', min: 50, max: 74 },
  critical: { label: 'Critical', min: 75, max: 100 },
};

const createValidationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const getRiskLevel = (score) => {
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    throw createValidationError('Risk score must be an integer from 0 to 100.');
  }

  if (score <= RISK_RANGES.low.max) {
    return RISK_RANGES.low.label;
  }

  if (score <= RISK_RANGES.medium.max) {
    return RISK_RANGES.medium.label;
  }

  if (score <= RISK_RANGES.high.max) {
    return RISK_RANGES.high.label;
  }

  return RISK_RANGES.critical.label;
};

const validateImpactPath = (impactPath, changedFiles, impactedFilePath) => {
  if (
    !Array.isArray(impactPath) ||
    impactPath.length < 2 ||
    impactPath.some((filePath) => typeof filePath !== 'string' || !filePath.trim()) ||
    !changedFiles.includes(impactPath[0]) ||
    impactPath[impactPath.length - 1] !== impactedFilePath
  ) {
    throw createValidationError(
      `Invalid impact path for impacted file: ${impactedFilePath}`,
    );
  }

  return impactPath.length - 1;
};

const makeCountFactor = ({
  name,
  count,
  pointsPerItem,
  cap,
  itemLabel,
  pointsLabel,
}) => {
  const unboundedScore = count * pointsPerItem;
  const score = Math.min(unboundedScore, cap);
  const capNote =
    unboundedScore > cap ? ` (capped at ${cap} from ${unboundedScore})` : '';
  const formattedLabel =
    count === 1 ? itemLabel.replace(/s$/, '') : itemLabel;

  return {
    name,
    count,
    [pointsLabel]: pointsPerItem,
    cap,
    score,
    explanation: `${count} ${formattedLabel} x ${pointsPerItem} points = ${score}${capNote}.`,
  };
};

const scoreAnalysis = (analysis) => {
  if (!analysis || typeof analysis !== 'object' || Array.isArray(analysis)) {
    throw createValidationError('Analysis result must be an object.');
  }

  const { changedFiles, impactedFiles, unresolvedImports } = analysis;

  if (
    !Array.isArray(changedFiles) ||
    changedFiles.length === 0 ||
    changedFiles.some((filePath) => typeof filePath !== 'string' || !filePath.trim())
  ) {
    throw createValidationError('Analysis must include at least one changed file.');
  }

  if (!Array.isArray(impactedFiles) || !Array.isArray(unresolvedImports)) {
    throw createValidationError(
      'Analysis must include impactedFiles and unresolvedImports arrays.',
    );
  }

  const changedPaths = new Set(changedFiles);
  const directFiles = [];
  const indirectFiles = [];
  let maximumDepth = 0;

  for (const impactedFile of impactedFiles) {
    if (
      !impactedFile ||
      typeof impactedFile !== 'object' ||
      typeof impactedFile.path !== 'string' ||
      !impactedFile.path.trim()
    ) {
      throw createValidationError('Each impacted file must include a path.');
    }

    const impactPaths = [impactedFile.impactPath];

    if (impactedFile.reasons !== undefined) {
      if (!Array.isArray(impactedFile.reasons)) {
        throw createValidationError(
          `Invalid reasons for impacted file: ${impactedFile.path}`,
        );
      }

      for (const reason of impactedFile.reasons) {
        if (!reason || typeof reason !== 'object') {
          throw createValidationError(
            `Invalid impact explanation for impacted file: ${impactedFile.path}`,
          );
        }

        impactPaths.push(reason.impactPath);
      }
    }

    const depths = impactPaths.map((impactPath) =>
      validateImpactPath(impactPath, changedFiles, impactedFile.path),
    );
    const shortestDepth = Math.min(...depths);

    if (impactedFile.impact !== (shortestDepth === 1 ? 'direct' : 'indirect')) {
      throw createValidationError(
        `Impact type does not match the shortest path for: ${impactedFile.path}`,
      );
    }

    maximumDepth = Math.max(maximumDepth, ...depths);

    if (shortestDepth === 1) {
      directFiles.push(impactedFile.path);
    } else {
      indirectFiles.push(impactedFile.path);
    }
  }

  for (const unresolvedImport of unresolvedImports) {
    if (
      !unresolvedImport ||
      typeof unresolvedImport !== 'object' ||
      typeof unresolvedImport.from !== 'string' ||
      !unresolvedImport.from.trim() ||
      typeof unresolvedImport.specifier !== 'string' ||
      !unresolvedImport.specifier.trim()
    ) {
      throw createValidationError(
        'Each unresolved import must include its source file and specifier.',
      );
    }
  }

  const directFactor = makeCountFactor({
    name: 'directlyImpactedFiles',
    count: directFiles.length,
    pointsPerItem: 20,
    cap: 40,
    itemLabel: 'directly impacted files',
    pointsLabel: 'pointsPerFile',
  });
  const indirectFactor = makeCountFactor({
    name: 'indirectlyImpactedFiles',
    count: indirectFiles.length,
    pointsPerItem: 8,
    cap: 24,
    itemLabel: 'indirectly impacted files',
    pointsLabel: 'pointsPerFile',
  });
  const depthScore = Math.min(Math.max(0, maximumDepth - 1) * 5, 15);
  const unboundedDepthScore = Math.max(0, maximumDepth - 1) * 5;
  const depthCapNote =
    unboundedDepthScore > 15 ? ` (capped at 15 from ${unboundedDepthScore})` : '';
  const depthFactor = {
    name: 'impactDepth',
    maximumDepth,
    pointsPerAdditionalLevel: 5,
    cap: 15,
    score: depthScore,
    explanation:
      maximumDepth > 1
        ? `Maximum impact depth ${maximumDepth} adds ${depthScore} points beyond the direct level${depthCapNote}.`
        : `Maximum impact depth ${maximumDepth} adds ${depthScore} points.`,
  };
  const unresolvedFactor = makeCountFactor({
    name: 'unresolvedRelativeImports',
    count: unresolvedImports.length,
    pointsPerItem: 7,
    cap: 21,
    itemLabel: 'unresolved relative imports',
    pointsLabel: 'pointsPerImport',
  });
  const factors = [
    directFactor,
    indirectFactor,
    depthFactor,
    unresolvedFactor,
  ];
  const score = Math.min(
    100,
    factors.reduce((total, factor) => total + factor.score, 0),
  );
  const level = getRiskLevel(score);
  const range = Object.values(RISK_RANGES).find(
    ({ label }) => label === level,
  );
  const testingChecklist = [
    {
      title: 'Test the changed files',
      files: [...changedPaths],
    },
  ];

  if (directFiles.length > 0) {
    testingChecklist.push({
      title: 'Run regression tests for direct impacts',
      files: directFiles,
    });
  }

  if (indirectFiles.length > 0) {
    testingChecklist.push({
      title: 'Run integration tests for indirect impacts',
      files: indirectFiles,
    });
  }

  if (unresolvedImports.length > 0) {
    testingChecklist.push({
      title: 'Resolve or verify unresolved relative imports',
      imports: unresolvedImports.map(({ from, specifier, line }) => ({
        from,
        specifier,
        ...(line === undefined ? {} : { line }),
      })),
    });
  }

  return {
    riskAssessment: {
      score,
      level,
      range: `${range.min}-${range.max}`,
      explanation: `Risk score ${score} is ${level} (${range.min}-${range.max}).`,
      factors,
    },
    testingChecklist,
  };
};

module.exports = {
  scoreAnalysis,
  getRiskLevel,
};
