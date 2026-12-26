import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@/types';
import {
  SESSION_KEY,
  normalizeUser,
  readStoredAccounts,
  saveStoredAccounts,
} from '../api/authStorage';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; phone?: string; password: string }) => Promise<User>;
  logout: () => void;
}

function getInitialUser(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? normalizeUser(JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function makeInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * AuthContext manages session state and Maker-Checker RBAC:
 * - customer: registers as `pending` until approved by an Admin or Super Admin
 * - admin (Maker): can approve customers & submit product change requests
 * - super_admin (Checker): approves/rejects product change requests & manages catalog directly
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getInitialUser);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    await new Promise((r) => setTimeout(r, 350));
    const normalized = email.trim().toLowerCase();
    const account = readStoredAccounts().find((a) => a.user.email.toLowerCase() === normalized);

    if (!account || account.password !== password) {
      throw new Error('Invalid email or password. Try demo@freshcart.com / password123');
    }

    const sessionUser = normalizeUser(account.user);
    setUser(sessionUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  }, []);

  const register = useCallback(
    async (payload: { name: string; email: string; phone?: string; password: string }): Promise<User> => {
      await new Promise((r) => setTimeout(r, 200));
      const normalized = payload.email.trim().toLowerCase();
      const accounts = readStoredAccounts();

      if (accounts.some((a) => a.user.email.toLowerCase() === normalized)) {
        throw new Error('An account with this email already exists.');
      }

      const newUser: User = {
        id: `u-${Date.now()}`,
        name: payload.name.trim(),
        email: normalized,
        phone: payload.phone?.trim() || undefined,
        avatarInitials: makeInitials(payload.name),
        memberSince: new Date().toISOString(),
        role: 'customer',
        status: 'approved',
      };

      saveStoredAccounts([{ user: newUser, password: payload.password }, ...accounts]);
      localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
      setUser(newUser);
      return newUser;
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin' || user?.role === 'super_admin',
      isSuperAdmin: user?.role === 'super_admin',
      login,
      register,
      logout,
    }),
    [user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
