import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ANALYSIS_LIMITS,
  analyzeProject,
  getAnalyses,
  getAnalysis,
} from './api';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DevPulse API service', () => {
  it('posts the supplied files and changed paths to the impact endpoint', async () => {
    const payload = {
      files: [{ path: 'src/app.ts', content: 'export const value = true;' }],
      changedFiles: ['src/app.ts'],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ riskAssessment: { score: 0 } }),
      }),
    );

    await analyzeProject(payload);

    expect(fetch).toHaveBeenCalledWith('/api/analyze/impact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  });

  it('requests a history page with its page and limit query', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [] }) }),
    );

    await getAnalyses({ page: 3, limit: 10 });

    expect(fetch).toHaveBeenCalledWith('/api/analyses?page=3&limit=10', {});
  });

  it('encodes an analysis id and reports useful API errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ message: 'Analysis history record not found.' }),
      }),
    );

    await expect(getAnalysis('bad/id')).rejects.toThrow(
      'Analysis history record not found.',
    );
    expect(fetch).toHaveBeenCalledWith('/api/analyses/bad%2Fid', {});
  });

  it('explains when the backend cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    await expect(getAnalyses()).rejects.toThrow(
      'Could not reach the DevPulse API. Check that the backend is running.',
    );
  });

  it('rejects oversized or malformed source snapshots before fetching', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const changedFile = 'src/main.ts';

    await expect(
      analyzeProject({
        files: [
          {
            path: changedFile,
            content: 'x'.repeat(ANALYSIS_LIMITS.maxSourceBytes + 1),
          },
        ],
        changedFiles: [changedFile],
      }),
    ).rejects.toThrow('Each source file must be 32 KB or smaller.');

    await expect(
      analyzeProject({
        files: [{ path: '../outside.ts', content: '' }],
        changedFiles: ['../outside.ts'],
      }),
    ).rejects.toThrow("without '..'");

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('enforces the complete serialized request size limit', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const files = Array.from({ length: 4 }, (_, index) => ({
      path: `src/file-${index}.ts`,
      content: 'x'.repeat(25 * 1024),
    }));

    await expect(
      analyzeProject({
        files,
        changedFiles: ['src/file-0.ts'],
      }),
    ).rejects.toThrow('The complete analysis request must be 90 KB or smaller.');

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
