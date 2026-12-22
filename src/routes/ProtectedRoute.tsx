import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { AwoLoader } from '../components/AwoLoader';
import { useTranslation } from '../i18n';

/**
 * Route guard for authenticated admin pages.
 * Shows a loading screen while restoring session state, or redirects unauthenticated visitors
 * to `/login` while preserving the attempted location for post-login navigation.
 */
export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const { isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <AwoLoader message={t('common.verifyingSession')} size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
