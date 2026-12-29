import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { RoleCode } from '@utms/shared-types';
import { useAuth } from '@/context/AuthContext';
import { PageSkeleton } from '@/components/ui';

/**
 * Frontend UX route guard.
 * Note: Actual security and record-level authorization are enforced by Developer B's backend API.
 */
export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: RoleCode[];
}) {
  const { user, isLoading, sessionExpired } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <PageSkeleton />
      </div>
    );
  }

  if (sessionExpired) {
    return <Navigate to="/session-expired" state={{ from: location.pathname }} replace />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user.status === 'PENDING_APPROVAL') {
    return <Navigate to="/account-pending" replace />;
  }

  if (user.status === 'SUSPENDED') {
    return <Navigate to="/account-suspended" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const permitted = allowedRoles.some((r) => user.roles.includes(r));
    if (!permitted) {
      return <Navigate to="/access-denied" replace />;
    }
  }

  return <>{children}</>;
}
