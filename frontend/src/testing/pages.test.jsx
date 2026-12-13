import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AnalyzePage from '../pages/AnalyzePage';
import DashboardPage from '../pages/DashboardPage';
import HistoryPage from '../pages/HistoryPage';
import { analyzeProject, getAnalyses } from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    analyzeProject: vi.fn(),
    getAnalyses: vi.fn(),
  };
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('dashboard and analysis pages', () => {
  it('shows dashboard metrics from the latest saved analysis', async () => {
    getAnalyses.mockResolvedValue({
      items: [
        {
          _id: 'history-id',
          createdAt: '2026-01-01T00:00:00.000Z',
          changedFiles: ['src/config.ts'],
          impactedFiles: [
            { impact: 'direct' },
            { impact: 'indirect' },
          ],
          unresolvedImports: [],
          riskAssessment: { score: 33, level: 'Medium', range: '25-49' },
        },
      ],
      pagination: { total: 4, page: 1, limit: 1, totalPages: 4 },
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('33')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Medium risk')).toBeInTheDocument();
    expect(screen.getByText('1 direct / 1 indirect')).toBeInTheDocument();
  });

  it('shows an empty dashboard instead of invented analysis data', async () => {
    getAnalyses.mockResolvedValue({
      items: [],
      pagination: { total: 0, page: 1, limit: 1, totalPages: 0 },
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Your dashboard is ready')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('validates changed file selection before submitting', async () => {
    render(<AnalyzePage />);

    fireEvent.change(screen.getByLabelText('Path for file 1'), {
      target: { value: 'src/app.ts' },
    });
    fireEvent.change(screen.getByLabelText('Contents for file 1'), {
      target: { value: 'export const value = true;' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analyze impact' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Select at least one changed file.',
    );
    expect(analyzeProject).not.toHaveBeenCalled();
  });

  it('rejects source paths and contents above the configured limits', async () => {
    render(<AnalyzePage />);

    fireEvent.change(screen.getByLabelText('Path for file 1'), {
      target: { value: 'a'.repeat(251) },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'File paths must be 250 characters or shorter.',
    );

    fireEvent.change(screen.getByLabelText('Contents for file 1'), {
      target: { value: 'x'.repeat(32 * 1024 + 1) },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Each source file must be 32 KB or smaller.',
    );
    expect(analyzeProject).not.toHaveBeenCalled();
  });

  it('submits source files and renders the real analysis response', async () => {
    analyzeProject.mockResolvedValue({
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
        explanation: 'Risk score 0 is Low (0-24).',
        factors: [],
      },
      testingChecklist: [
        { title: 'Test the changed files', files: ['src/app.ts'] },
      ],
    });

    render(<AnalyzePage />);

    fireEvent.change(screen.getByLabelText('Path for file 1'), {
      target: { value: 'src/app.ts' },
    });
    fireEvent.change(screen.getByLabelText('Contents for file 1'), {
      target: { value: 'export const value = true;' },
    });
    fireEvent.click(screen.getByLabelText('Mark src/app.ts as changed'));
    fireEvent.click(screen.getByRole('button', { name: 'Analyze impact' }));

    await waitFor(() => {
      expect(analyzeProject).toHaveBeenCalledWith({
        files: [{ path: 'src/app.ts', content: 'export const value = true;' }],
        changedFiles: ['src/app.ts'],
      });
    });
    expect(await screen.findByText('Change impact report')).toBeInTheDocument();
    expect(screen.getByText('Risk score 0 is Low (0-24).')).toBeInTheDocument();
  });
});

describe('history page', () => {
  it('uses server pagination to load the next page', async () => {
    getAnalyses
      .mockResolvedValueOnce({
        items: [
          {
            _id: 'first',
            changedFiles: ['src/one.ts'],
            impactedFiles: [],
            riskAssessment: { score: 10, level: 'Low' },
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        pagination: { page: 1, limit: 20, total: 21, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        items: [
          {
            _id: 'second',
            changedFiles: ['src/two.ts'],
            impactedFiles: [],
            riskAssessment: { score: 20, level: 'Low' },
            createdAt: '2026-01-02T00:00:00.000Z',
          },
        ],
        pagination: { page: 2, limit: 20, total: 21, totalPages: 2 },
      });

    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('src/one.ts')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('src/two.ts')).toBeInTheDocument();
    expect(getAnalyses).toHaveBeenNthCalledWith(2, { page: 2, limit: 20 });
  });
});
