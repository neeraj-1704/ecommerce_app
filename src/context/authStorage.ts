import type { User } from '../types';

export interface StoredAccount {
  user: User;
  password: string;
}

export const SESSION_KEY = 'freshcart_session_v1';
export const ACCOUNTS_KEY = 'freshcart_accounts_v1';

export const SEED_ACCOUNTS: StoredAccount[] = [
  {
    user: {
      id: 'u-demo-1',
      name: 'Alex Morgan',
      email: 'demo@freshcart.com',
      phone: '+1 555 234 5678',
      avatarInitials: 'AM',
      memberSince: '2025-01-15T10:00:00.000Z',
      role: 'customer',
      status: 'approved',
    },
    password: 'password123',
  },
  {
    user: {
      id: 'u-admin-1',
      name: 'Store Admin',
      email: 'admin@freshcart.com',
      phone: '+1 555 987 6543',
      avatarInitials: 'SA',
      memberSince: '2024-06-01T08:00:00.000Z',
      role: 'admin',
      status: 'approved',
    },
    password: 'admin123',
  },
  {
    user: {
      id: 'u-super-1',
      name: 'Super Admin',
      email: 'superadmin@freshcart.com',
      phone: '+1 555 000 0001',
      avatarInitials: 'SS',
      memberSince: '2024-01-01T08:00:00.000Z',
      role: 'super_admin',
      status: 'approved',
    },
    password: 'super123',
  },
];

export function normalizeUser(user: User): User {
  const role =
    user.role === 'super_admin' || user.role === 'admin' ? user.role : 'customer';
  const status =
    user.status === 'pending' || user.status === 'rejected' ? user.status : 'approved';
  return { ...user, role, status };
}

export function readStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const saved = raw ? (JSON.parse(raw) as StoredAccount[]) : [];
    const normalized = saved.map((a) => ({ ...a, user: normalizeUser(a.user) }));
    const missingSeeds = SEED_ACCOUNTS.filter(
      (seed) =>
        !normalized.some((a) => a.user.email.toLowerCase() === seed.user.email.toLowerCase())
    );
    return [...missingSeeds, ...normalized];
  } catch {
    return SEED_ACCOUNTS;
  }
}

export function saveStoredAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}
