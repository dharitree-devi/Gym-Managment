import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, LockKeyhole, Compass, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../routes/ProtectedRoute';

function StatusPageLayout({ icon: Icon, code, title, description, tone = 'danger' }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const iconStyles =
    tone === 'warning'
      ? 'bg-amber-50 text-[#D97706]'
      : tone === 'info'
      ? 'bg-blue-50 text-[#2563EB]'
      : 'bg-red-50 text-[#B91C1C]';

  const homePath = currentUser ? getDefaultRouteForRole(currentUser.role) : '/login';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="bg-white max-w-md w-full rounded-card border border-[#E2E8F0] shadow-sm p-8 text-center">
        <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center mb-4 ${iconStyles}`}>
          <Icon className="w-7 h-7" />
        </div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400">{code}</p>
        <h1 className="text-xl font-bold text-[#14263D] mt-1">{title}</h1>
        <p className="text-xs text-slate-600 mt-2 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>
            Go Back
          </Button>
          <Button variant="primary" onClick={() => navigate(homePath, { replace: true })}>
            {currentUser ? 'My Dashboard' : 'Sign In'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <StatusPageLayout
      icon={LockKeyhole}
      code="401 · Unauthorized"
      title="Authentication Required"
      description="Your session has expired or you are not signed in. Please authenticate to continue."
      tone="warning"
    />
  );
}

export function ForbiddenPage() {
  return (
    <StatusPageLayout
      icon={ShieldAlert}
      code="403 · Forbidden"
      title="Access Denied"
      description="Your current role does not have permission to view this dashboard or tenant resource. Backend RBAC also enforces this rule."
      tone="danger"
    />
  );
}

export function NotFoundPage() {
  return (
    <StatusPageLayout
      icon={Compass}
      code="404 · Not Found"
      title="Page Not Found"
      description="The route you requested does not exist in the Jovix Gym Management System."
      tone="info"
    />
  );
}
