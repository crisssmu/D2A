import { create } from 'zustand';
import type { Permission, RoleId } from '@/lib/permissions';

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export interface SessionUser {
    id: string;
    email: string | null;
    name: string | null;
    last_name: string | null;
}

export interface SessionPayload {
    user: SessionUser;
    role: RoleId;
    roleName: string;
    permissions: Permission[];
}

interface AuthState {
    status: AuthStatus;
    user: SessionUser | null;
    role: RoleId | null;
    roleName: string | null;
    permissions: Permission[];
    setSession: (session: SessionPayload) => void;
    clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    status: 'unknown',
    user: null,
    role: null,
    roleName: null,
    permissions: [],
    setSession: ({ user, role, roleName, permissions }) =>
        set({ status: 'authenticated', user, role, roleName, permissions }),
    clearSession: () =>
        set({ status: 'anonymous', user: null, role: null, roleName: null, permissions: [] }),
}));
