const path = require('node:path');

const SOURCE_EXTENSIONS = ['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx'];

const createClientError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const normalizeProjectPath = (filePath) => {
  if (typeof filePath !== 'string' || filePath.trim() === '') {
    throw createClientError('Each file path must be a non-empty string.');
  }

  const normalizedSeparators = filePath.replace(/\\/g, '/');

  if (
    normalizedSeparators.startsWith('/') ||
    /^[a-zA-Z]:/.test(normalizedSeparators)
  ) {
    throw createClientError(`Project paths must be relative: ${filePath}`);
  }

  const segments = normalizedSeparators.split('/');

  if (segments.includes('..')) {
    throw createClientError(`Project paths cannot contain '..': ${filePath}`);
  }

  const normalizedPath = path.posix.normalize(normalizedSeparators);

  if (normalizedPath === '.' || normalizedPath.startsWith('../')) {
    throw createClientError(`Invalid project path: ${filePath}`);
  }

  return normalizedPath;
};

const getResolutionCandidates = (importerPath, specifier) => {
  const targetPath = path.posix.normalize(
    path.posix.join(path.posix.dirname(importerPath), specifier),
  );

  if (targetPath === '..' || targetPath.startsWith('../')) {
    return [];
  }

  const candidates = [targetPath];

  if (!path.posix.extname(targetPath)) {
    for (const extension of SOURCE_EXTENSIONS) {
      candidates.push(`${targetPath}${extension}`);
    }
  }

  if (!path.posix.extname(targetPath)) {
    for (const extension of SOURCE_EXTENSIONS) {
      candidates.push(path.posix.join(targetPath, `index${extension}`));
    }
  }

  return candidates;
};

const resolveDependency = (importerPath, specifier, projectFiles) => {
  if (!specifier.startsWith('.')) {
    return { type: 'external' };
  }

  const candidates = getResolutionCandidates(importerPath, specifier);
  const targetPath = candidates.find((candidate) => projectFiles.has(candidate));

  if (!targetPath) {
    return { type: 'unresolved' };
  }

  return { type: 'local', targetPath };
};

module.exports = {
  normalizeProjectPath,
  resolveDependency,
};
