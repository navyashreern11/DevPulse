export const ANALYSIS_LIMITS = {
  maxFiles: 20,
  maxPathLength: 250,
  maxSourceBytes: 32 * 1024,
  maxRequestBytes: 90 * 1024,
};

const sourceExtensions = new Set([
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
]);

const getByteLength = (value) => new Blob([value]).size;

export const validateAnalysisPayload = (payload = {}) => {
  const { files, changedFiles } = payload || {};

  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('Add at least one source file.');
  }

  if (files.length > ANALYSIS_LIMITS.maxFiles) {
    throw new Error(`An analysis can include at most ${ANALYSIS_LIMITS.maxFiles} files.`);
  }

  const paths = new Set();
  const normalizedFiles = [];

  for (const file of files) {
    if (
      !file ||
      typeof file.path !== 'string' ||
      typeof file.content !== 'string' ||
      !file.path.trim()
    ) {
      throw new Error('Each source file needs a path and text contents.');
    }

    const filePath = file.path.trim().replace(/\\/g, '/');

    if (
      filePath.length > ANALYSIS_LIMITS.maxPathLength ||
      filePath.startsWith('/') ||
      /^[a-zA-Z]:/.test(filePath) ||
      filePath.split('/').includes('..')
    ) {
      throw new Error(
        `Use a relative file path without '..' and no longer than ${ANALYSIS_LIMITS.maxPathLength} characters.`,
      );
    }

    const extension = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();

    if (!sourceExtensions.has(extension)) {
      throw new Error('Use a supported JavaScript or TypeScript file extension.');
    }

    if (paths.has(filePath)) {
      throw new Error('Each source file must have a unique path.');
    }

    if (getByteLength(file.content) > ANALYSIS_LIMITS.maxSourceBytes) {
      throw new Error('Each source file must be 32 KB or smaller.');
    }

    paths.add(filePath);
    normalizedFiles.push({ path: filePath, content: file.content });
  }

  if (
    !Array.isArray(changedFiles) ||
    changedFiles.length === 0 ||
    changedFiles.some(
      (filePath) =>
        typeof filePath !== 'string' ||
        !paths.has(filePath.trim().replace(/\\/g, '/')),
    )
  ) {
    throw new Error('Select at least one changed file included in the snapshot.');
  }

  const normalizedChangedFiles = changedFiles.map((filePath) =>
    filePath.trim().replace(/\\/g, '/'),
  );
  const normalizedPayload = {
    files: normalizedFiles,
    changedFiles: normalizedChangedFiles,
  };
  const payloadSize = getByteLength(JSON.stringify(normalizedPayload));

  if (payloadSize > ANALYSIS_LIMITS.maxRequestBytes) {
    throw new Error('The complete analysis request must be 90 KB or smaller.');
  }

  return normalizedPayload;
};

const request = async (path, options = {}) => {
  let response;

  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error('Could not reach the DevPulse API. Check that the backend is running.');
  }

  let body;

  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    throw new Error(body?.message || `The request failed (${response.status}).`);
  }

  return body;
};

export const analyzeProject = async (payload) => {
  const normalizedPayload = validateAnalysisPayload(payload);

  return request('/analyze/impact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(normalizedPayload),
  });
};

export const getAnalyses = ({ page = 1, limit = 20 } = {}) => {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return request(`/analyses?${query.toString()}`);
};

export const getAnalysis = (id) =>
  request(`/analyses/${encodeURIComponent(id)}`);
