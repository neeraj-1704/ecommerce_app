import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from '../LoginPage';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';

function renderLogin() {
  return render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<div>Home Destination</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

describe('LoginPage', () => {
  it('shows validation errors when submitted with empty fields', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const emailErrors = await screen.findAllByText(/email is required/i);
    expect(emailErrors.length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText(/invalid login details/i)).toBeInTheDocument();
    expect(await screen.findByText(/password must be at least 6 characters/i)).toBeInTheDocument();
  });

  it('does not expose any Admin button on the public login page', () => {
    renderLogin();

    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument();
  });

  it('fills demo customer credentials and signs in to the home page', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /fill demo credentials/i }));
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(
      () => {
        expect(screen.getByText('Home Destination')).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });
});
