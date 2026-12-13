const babelParser = require('@babel/parser');
const path = require('node:path');

const SUPPORTED_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
]);

const parseDependencies = (filePath, content) => {
  const extension = path.posix.extname(filePath).toLowerCase();

  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    const error = new Error(`Unsupported source file type: ${filePath}`);
    error.statusCode = 400;
    throw error;
  }

  let ast;

  try {
    ast = babelParser.parse(content, {
      sourceFilename: filePath,
      sourceType: 'unambiguous',
      plugins: ['typescript', 'jsx'],
    });
  } catch (error) {
    error.statusCode = 400;
    error.message = `Could not parse ${filePath}: ${error.message}`;
    throw error;
  }

  const dependencies = [];

  for (const statement of ast.program.body) {
    if (statement.type === 'ImportDeclaration') {
      dependencies.push({
        specifier: statement.source.value,
        kind: 'import',
        line: statement.loc.start.line,
      });
    } else if (
      (statement.type === 'ExportNamedDeclaration' ||
        statement.type === 'ExportAllDeclaration') &&
      statement.source
    ) {
      dependencies.push({
        specifier: statement.source.value,
        kind: 're-export',
        line: statement.loc.start.line,
      });
    }
  }

  return dependencies;
};

module.exports = {
  parseDependencies,
  SUPPORTED_EXTENSIONS,
};
