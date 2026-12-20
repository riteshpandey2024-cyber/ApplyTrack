import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../../context/authContextObject';
import ProtectedRoute from './ProtectedRoute';

const renderAt = (status) =>
  render(
    <AuthContext.Provider value={{ status, user: null }}>
      <MemoryRouter initialEntries={['/applications']}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/applications" element={<p>Secret applications</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe('ProtectedRoute', () => {
  it('shows protected content for an authenticated user', () => {
    renderAt('authenticated');
    expect(screen.getByText('Secret applications')).toBeInTheDocument();
  });

  it('redirects an anonymous visitor to the login page', () => {
    renderAt('anonymous');
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret applications')).not.toBeInTheDocument();
  });

  it('shows a session check while the session is being verified, without revealing content', () => {
    renderAt('loading');
    expect(screen.getByText('Checking your session…')).toBeInTheDocument();
    expect(screen.queryByText('Secret applications')).not.toBeInTheDocument();
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
  });
});
