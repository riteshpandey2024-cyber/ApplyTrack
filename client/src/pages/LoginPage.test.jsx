import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import * as authService from '../services/authService';
import LoginPage from './LoginPage';

vi.mock('../services/authService', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));

const unauthorized = () => Object.assign(new Error('Request failed'), {
  response: { status: 401, data: { success: false, code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
});

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>
  );

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Session check on load: no active session.
    authService.getCurrentUser.mockRejectedValue(unauthorized());
  });

  it('shows validation messages and does not call the API for an empty form', async () => {
    const user = userEvent.setup();
    renderLogin();
    await screen.findByRole('heading', { name: 'Welcome back' });

    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('shows the server message for invalid credentials', async () => {
    const user = userEvent.setup();
    authService.login.mockRejectedValue(unauthorized());
    renderLogin();
    await screen.findByRole('heading', { name: 'Welcome back' });

    await user.type(screen.getByLabelText(/^Email address/), 'jane@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });

  it('shows a network message when the server cannot be reached', async () => {
    const user = userEvent.setup();
    authService.login.mockRejectedValue(new Error('Network Error'));
    renderLogin();
    await screen.findByRole('heading', { name: 'Welcome back' });

    await user.type(screen.getByLabelText(/^Email address/), 'jane@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Cannot reach the server. Check your connection and try again.')).toBeInTheDocument();
  });

  it('does not show the server session check as a user-facing error on a fresh visit', async () => {
    renderLogin();
    await waitFor(() => expect(authService.getCurrentUser).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
