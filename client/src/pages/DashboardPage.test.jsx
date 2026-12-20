import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dashboardService from '../services/dashboardService';
import DashboardPage from './DashboardPage';

vi.mock('../services/dashboardService', () => ({ getDashboardStats: vi.fn() }));

const emptyStats = {
  total: 0, active: 0, applied: 0, assessment: 0, interview: 0, offer: 0, rejected: 0, withdrawn: 0,
  weeklyActivity: Array.from({ length: 8 }, (_, i) => ({ weekStart: new Date(Date.UTC(2026, 10, 22 + i * 7)).toISOString(), count: 0 })),
  upcomingInterviews: [],
  recentApplications: [],
};

const renderDashboard = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>
  );

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows a loading state while stats are fetched', () => {
    dashboardService.getDashboardStats.mockReturnValue(new Promise(() => {}));
    renderDashboard();
    expect(screen.getByText('Loading your dashboard…')).toBeInTheDocument();
  });

  it('shows an empty activity state and no misleading footnote when there are no applications', async () => {
    dashboardService.getDashboardStats.mockResolvedValue(emptyStats);
    renderDashboard();

    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
    expect(screen.queryByText(/Counts every application/)).not.toBeInTheDocument();
  });

  it('shows a readable error with a retry action when the server fails', async () => {
    const user = userEvent.setup();
    dashboardService.getDashboardStats.mockRejectedValueOnce({
      response: { status: 500, data: { message: 'E11000 internal details' } },
    });
    renderDashboard();

    expect(await screen.findByText('Could not load the dashboard')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong on our side. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText(/E11000/)).not.toBeInTheDocument();

    dashboardService.getDashboardStats.mockResolvedValueOnce(emptyStats);
    await user.click(screen.getByRole('button', { name: /try again|retry/i }));
    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
  });
});
