import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/ui';

export function getDefaultRouteForRole(role) {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/super-admin';
    case 'GYM_ADMIN':
      return '/gym-admin';
    case 'TRAINER':
      return '/trainer';
    case 'CUSTOMER':
      return '/customer';
    default:
      return '/forbidden';
  }
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { currentUser, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/forbidden" replace />;
  }

  return children;
}
