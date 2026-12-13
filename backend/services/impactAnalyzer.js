const { parseDependencies } = require('./dependencyParser');
const {
  normalizeProjectPath,
  resolveDependency,
} = require('./dependencyResolver');

const createClientError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const buildReason = (edges) => {
  const dependentToChanged = [...edges].reverse();
  const [firstEdge, ...remainingEdges] = dependentToChanged;
  const describeEdge = (edge) => {
    const relation = edge.kind === 're-export' ? 're-exports' : 'imports';
    return `${edge.from} ${relation} ${edge.to} via '${edge.specifier}'`;
  };

  let reason = describeEdge(firstEdge);

  for (const edge of remainingEdges) {
    reason += `, which ${describeEdge(edge).slice(edge.from.length + 1)}`;
  }

  return `${reason}.`;
};

const analyzeImpact = (requestBody) => {
  if (!requestBody || typeof requestBody !== 'object' || Array.isArray(requestBody)) {
    throw createClientError('The request body must be a JSON object.');
  }

  const { files, changedFiles } = requestBody;

  if (!Array.isArray(files) || files.length === 0) {
    throw createClientError('files must be a non-empty array.');
  }

  if (!Array.isArray(changedFiles) || changedFiles.length === 0) {
    throw createClientError('changedFiles must be a non-empty array.');
  }

  const filesByPath = new Map();

  for (const file of files) {
    if (!file || typeof file !== 'object' || typeof file.content !== 'string') {
      throw createClientError('Each file must include a path and string content.');
    }

    const filePath = normalizeProjectPath(file.path);

    if (filesByPath.has(filePath)) {
      throw createClientError(`Duplicate project file path: ${filePath}`);
    }

    filesByPath.set(filePath, file.content);
  }

  const normalizedChangedFiles = [
    ...new Set(changedFiles.map(normalizeProjectPath)),
  ];

  for (const changedPath of normalizedChangedFiles) {
    if (!filesByPath.has(changedPath)) {
      throw createClientError(
        `Changed file is not included in files: ${changedPath}`,
      );
    }
  }

  const projectFiles = new Set(filesByPath.keys());
  const graphEdges = [];
  const unresolvedImports = [];

  for (const [filePath, content] of filesByPath) {
    const dependencies = parseDependencies(filePath, content);

    for (const dependency of dependencies) {
      const resolution = resolveDependency(
        filePath,
        dependency.specifier,
        projectFiles,
      );

      if (resolution.type === 'local') {
        graphEdges.push({
          from: filePath,
          to: resolution.targetPath,
          specifier: dependency.specifier,
          kind: dependency.kind,
          line: dependency.line,
        });
      } else if (resolution.type === 'unresolved') {
        unresolvedImports.push({
          from: filePath,
          specifier: dependency.specifier,
          kind: dependency.kind,
          line: dependency.line,
        });
      }
    }
  }

  const reverseGraph = new Map();

  for (const edge of graphEdges) {
    if (!reverseGraph.has(edge.to)) {
      reverseGraph.set(edge.to, []);
    }

    reverseGraph.get(edge.to).push(edge);
  }

  const impactsByPath = new Map();

  for (const changedFile of normalizedChangedFiles) {
    const visited = new Set([changedFile]);
    const queue = [
      { currentPath: changedFile, impactPath: [changedFile], edges: [] },
    ];

    while (queue.length > 0) {
      const current = queue.shift();
      const incomingEdges = reverseGraph.get(current.currentPath) || [];

      for (const edge of incomingEdges) {
        if (visited.has(edge.from)) {
          continue;
        }

        visited.add(edge.from);

        const impactPath = [...current.impactPath, edge.from];
        const edges = [...current.edges, edge];

        if (!normalizedChangedFiles.includes(edge.from)) {
          const impactDetail = {
            changedFile,
            impact: edges.length === 1 ? 'direct' : 'indirect',
            impactPath,
            reason: buildReason(edges),
          };

          if (!impactsByPath.has(edge.from)) {
            impactsByPath.set(edge.from, []);
          }

          impactsByPath.get(edge.from).push(impactDetail);
        }

        queue.push({ currentPath: edge.from, impactPath, edges });
      }
    }
  }

  const impactedFiles = [...impactsByPath.entries()].map(
    ([filePath, impactDetails]) => {
      const primaryImpact = [...impactDetails].sort(
        (left, right) => left.impactPath.length - right.impactPath.length,
      )[0];

      return {
        path: filePath,
        impact: primaryImpact.impact,
        impactPath: primaryImpact.impactPath,
        reason: primaryImpact.reason,
        affectedBy: impactDetails.map((detail) => detail.changedFile),
        reasons: impactDetails.map((detail) => ({
          changedFile: detail.changedFile,
          impactPath: detail.impactPath,
          reason: detail.reason,
        })),
      };
    },
  );

  return {
    graph: {
      nodes: [...projectFiles].map((filePath) => ({ path: filePath })),
      edges: graphEdges,
    },
    changedFiles: normalizedChangedFiles,
    impactedFiles,
    unresolvedImports,
  };
};

module.exports = analyzeImpact;
