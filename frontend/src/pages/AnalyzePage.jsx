import { useState } from 'react';
import AnalysisResult from '../components/AnalysisResult';
import ErrorMessage from '../components/ErrorMessage';
import {
  ANALYSIS_LIMITS,
  analyzeProject,
  validateAnalysisPayload,
} from '../services/api';

let nextFileId = 1;
const createFileEntry = () => ({
  id: nextFileId++,
  path: '',
  content: '',
});

function AnalyzePage() {
  const [files, setFiles] = useState([createFileEntry()]);
  const [changedIds, setChangedIds] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateFile = (fileId, property, value) => {
    if (
      property === 'path' &&
      value.length > ANALYSIS_LIMITS.maxPathLength
    ) {
      setValidationError(
        `File paths must be ${ANALYSIS_LIMITS.maxPathLength} characters or shorter.`,
      );
      return;
    }

    if (
      property === 'content' &&
      new Blob([value]).size > ANALYSIS_LIMITS.maxSourceBytes
    ) {
      setValidationError('Each source file must be 32 KB or smaller.');
      return;
    }

    setFiles((currentFiles) =>
      currentFiles.map((file) =>
        file.id === fileId ? { ...file, [property]: value } : file,
      ),
    );
    setAnalysis(null);
    setValidationError('');
    setApiError('');
  };

  const toggleChangedFile = (fileId) => {
    setChangedIds((currentIds) =>
      currentIds.includes(fileId)
        ? currentIds.filter((id) => id !== fileId)
        : [...currentIds, fileId],
    );
    setAnalysis(null);
  };

  const addFile = () => {
    setFiles((currentFiles) => [...currentFiles, createFileEntry()]);
  };

  const removeFile = (fileId) => {
    setFiles((currentFiles) => currentFiles.filter((file) => file.id !== fileId));
    setChangedIds((currentIds) => currentIds.filter((id) => id !== fileId));
    setAnalysis(null);
  };

  const submitAnalysis = async (event) => {
    event.preventDefault();
    setValidationError('');
    setApiError('');
    setAnalysis(null);

    const trimmedPaths = files.map((file) =>
      file.path.trim().replace(/\\/g, '/'),
    );

    if (files.length === 0 || trimmedPaths.some((filePath) => !filePath)) {
      setValidationError('Add a valid project-relative path for every source file.');
      return;
    }

    if (new Set(trimmedPaths).size !== trimmedPaths.length) {
      setValidationError('Each source file must have a unique path.');
      return;
    }

    if (changedIds.length === 0) {
      setValidationError('Select at least one changed file.');
      return;
    }

    const selectedIds = new Set(changedIds);
    const payload = {
      files: files.map(({ path, content }) => ({
        path: path.trim().replace(/\\/g, '/'),
        content,
      })),
      changedFiles: files
        .filter((file) => selectedIds.has(file.id))
        .map((file) => file.path.trim().replace(/\\/g, '/')),
    };

    let validatedPayload;

    try {
      validatedPayload = validateAnalysisPayload(payload);
    } catch (validationError) {
      setValidationError(validationError.message);
      return;
    }

    setSubmitting(true);

    try {
      const result = await analyzeProject(validatedPayload);
      setAnalysis(result);
    } catch (requestError) {
      setApiError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Impact workspace</p>
          <h1>Analyze a change</h1>
          <p>
            Add the relevant JavaScript or TypeScript files, then select which
            ones changed.
          </p>
        </div>
      </section>

      <form className="panel analysis-form" onSubmit={submitAnalysis}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Project snapshot</p>
            <h2>Source files</h2>
          </div>
          <button
            className="button button--quiet"
            type="button"
            onClick={addFile}
            disabled={files.length >= ANALYSIS_LIMITS.maxFiles}
          >
            Add a file
          </button>
        </div>

        <p className="muted-copy">
          Source contents are sent to the analyzer for this request and are not
          included in saved history. Up to {ANALYSIS_LIMITS.maxFiles} files are
          allowed; paths are limited to {ANALYSIS_LIMITS.maxPathLength} characters,
          each source file to 32 KB, and the complete request to 90 KB.
        </p>

        <div className="file-entry-list">
          {files.map((file, index) => (
            <fieldset className="file-entry" key={file.id}>
              <legend>File {index + 1}</legend>
              <div className="file-entry__top">
                <label className="field-group">
                  <span>Project-relative path</span>
                  <input
                    aria-label={`Path for file ${index + 1}`}
                    autoComplete="off"
                    placeholder="src/components/Widget.tsx"
                    value={file.path}
                    onChange={(event) =>
                      updateFile(file.id, 'path', event.target.value)
                    }
                  />
                </label>
                <button
                  className="button button--remove"
                  type="button"
                  disabled={files.length === 1}
                  onClick={() => removeFile(file.id)}
                  aria-label={`Remove file ${index + 1}`}
                >
                  Remove
                </button>
              </div>
              <label className="field-group">
                <span>Source contents</span>
                <textarea
                  aria-label={`Contents for file ${index + 1}`}
                  placeholder="Paste the source file contents"
                  rows="6"
                  spellCheck="false"
                  value={file.content}
                  onChange={(event) =>
                    updateFile(file.id, 'content', event.target.value)
                  }
                />
              </label>
              <label className="changed-toggle">
                <input
                  type="checkbox"
                  checked={changedIds.includes(file.id)}
                  disabled={!file.path.trim()}
                  onChange={() => toggleChangedFile(file.id)}
                  aria-label={`Mark ${file.path.trim() || `file ${index + 1}`} as changed`}
                />
                <span>This file changed</span>
              </label>
            </fieldset>
          ))}
        </div>

        {validationError && <ErrorMessage message={validationError} />}
        {apiError && <ErrorMessage message={apiError} />}

        <div className="form-actions">
          <span className="muted-copy">
            {files.length} source {files.length === 1 ? 'file' : 'files'} added
          </span>
          <button
            className="button button--primary"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Analyzing...' : 'Analyze impact'}
          </button>
        </div>
      </form>

      {submitting && (
        <div className="loading-state" role="status" aria-live="polite">
          Analyzing dependencies and calculating risk...
        </div>
      )}
      {analysis && <AnalysisResult analysis={analysis} />}
    </div>
  );
}

export default AnalyzePage;
