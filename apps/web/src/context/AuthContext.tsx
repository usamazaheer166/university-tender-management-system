import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { PermissionCode, RoleCode, UserProfile } from '@utms/shared-types';
import { api } from '@/services/adapters';
import {
  clearStoredTokens,
  getStoredAccessToken,
  onSessionExpired,
  setStoredTokens,
} from '@/services/api/client';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: RoleCode[]) => boolean;
  hasPermission: (perm: PermissionCode) => boolean;
  getDefaultDashboardPath: (roles?: RoleCode[]) => string;
  clearSessionExpiredFlag: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDashboardPathForRoles(roles?: RoleCode[]): string {
  if (!roles || roles.length === 0) return '/';
  if (roles.includes('SUPER_ADMIN')) return '/admin';
  if (roles.includes('PROCUREMENT_OFFICER')) return '/procurement';
  if (roles.includes('APPROVER')) return '/approver';
  if (roles.includes('COMMITTEE_MEMBER')) return '/committee';
  if (roles.includes('DEPARTMENT_REP')) return '/department';
  if (roles.includes('VENDOR')) return '/vendor';
  return '/profile';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await api.auth.getMe();
      setUser(profile);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const token = getStoredAccessToken();
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }
      try {
        const profile = await api.auth.getMe();
        if (active) setUser(profile);
      } catch {
        clearStoredTokens();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void bootstrap();

    const unsub = onSessionExpired(() => {
      setUser(null);
      setSessionExpired(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string, rememberMe = true) => {
    const session = await api.auth.login({ identifier, password });
    setStoredTokens(session.tokens.accessToken, session.tokens.refreshToken, rememberMe);
    setSessionExpired(false);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      clearStoredTokens();
      setUser(null);
    }
  }, []);

  const hasRole = useCallback(
    (...roles: RoleCode[]) => {
      if (!user) return false;
      return roles.some((r) => user.roles.includes(r));
    },
    [user],
  );

  const hasPermission = useCallback(
    (perm: PermissionCode) => {
      if (!user) return false;
      return user.permissions.includes(perm);
    },
    [user],
  );

  const getDefaultDashboardPath = useCallback(
    (roles?: RoleCode[]) => getDashboardPathForRoles(roles ?? user?.roles),
    [user],
  );

  const clearSessionExpiredFlag = useCallback(() => setSessionExpired(false), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        sessionExpired,
        login,
        logout,
        refreshUser,
        hasRole,
        hasPermission,
        getDefaultDashboardPath,
        clearSessionExpiredFlag,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
