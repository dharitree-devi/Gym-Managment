import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Dumbbell,
  CreditCard,
  QrCode,
  Activity,
  Settings,
  FileText,
  LogOut,
  Zap,
  X,
  UserCog,
  TrendingUp,
  Apple,
  Bell,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { currentUser, activeGym, logout } = useAuth();
  const role = currentUser?.role;

  const navItemsByRole = {
    SUPER_ADMIN: [
      { to: '/super-admin', label: 'Platform Overview', icon: LayoutDashboard, end: true },
      { to: '/super-admin/gyms', label: 'Gyms & Tenants', icon: Building2 },
      { to: '/super-admin/owners', label: 'Gym Owners', icon: UserCog },
      { to: '/super-admin/revenue', label: 'Platform Revenue', icon: TrendingUp },
      { to: '/super-admin/system', label: 'System Monitor', icon: Activity },
      { to: '/super-admin/logs', label: 'Audit Logs', icon: FileText },
      { to: '/super-admin/settings', label: 'Platform Settings', icon: Settings },
    ],
    GYM_ADMIN: [
      { to: '/gym-admin', label: 'Gym Overview', icon: LayoutDashboard, end: true },
      { to: '/gym-admin/members', label: 'Members Directory', icon: Users },
      { to: '/gym-admin/trainers', label: 'Trainers & Coaches', icon: Dumbbell },
      { to: '/gym-admin/plans', label: 'Plans & Payments', icon: CreditCard },
      { to: '/gym-admin/attendance', label: 'QR Attendance', icon: QrCode },
      { to: '/gym-admin/logs', label: 'Gym Activity Logs', icon: FileText },
      { to: '/gym-admin/settings', label: 'Gym Profile & Logo', icon: Settings },
    ],
    TRAINER: [
      { to: '/trainer', label: 'Trainer Overview', icon: LayoutDashboard, end: true },
      { to: '/trainer/members', label: 'My Members', icon: Users },
      { to: '/trainer/workouts', label: 'Workout Plans', icon: Dumbbell },
      { to: '/trainer/diets', label: 'Diet Plans', icon: Apple },
      { to: '/trainer/progress', label: 'Track Progress', icon: TrendingUp },
    ],
    CUSTOMER: [
      { to: '/customer', label: 'My Overview', icon: LayoutDashboard, end: true },
      { to: '/customer/workouts', label: 'My Workouts', icon: Dumbbell },
      { to: '/customer/diets', label: 'My Diet Plan', icon: Apple },
      { to: '/customer/progress', label: 'Track Progress', icon: TrendingUp },
      { to: '/customer/attendance', label: 'QR Check-In', icon: QrCode },
      { to: '/customer/notifications', label: 'Notifications', icon: Bell },
      { to: '/customer/membership', label: 'Membership & Payments', icon: CreditCard },
    ],
  };

  const navItems = navItemsByRole[role] || [];
  const isSuperAdmin = role === 'SUPER_ADMIN';

  const brandTitle = isSuperAdmin ? 'Jovix Gym ERP' : activeGym?.name || 'Jovix Tenant';
  const brandSubtitle = isSuperAdmin ? 'Platform Control' : 'Gym Tenant Workspace';

  const content = (
    <aside className="w-64 bg-[#14263D] text-white flex flex-col h-full border-r border-slate-800 select-none">
      {/* Brand / Tenant Logo Header */}
      <div className="p-5 flex items-center justify-between gap-3 border-b border-slate-700/80">
        <div className="flex items-center gap-3 min-w-0">
          {!isSuperAdmin && activeGym?.logo_url ? (
            <img
              src={activeGym.logo_url}
              alt={`${brandTitle} logo`}
              className="w-10 h-10 rounded-interactive object-cover border border-teal-400/40 bg-white flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-interactive bg-gradient-to-br from-[#2563EB] to-[#0F766E] flex items-center justify-center shadow-md flex-shrink-0">
              {isSuperAdmin ? (
                <Zap className="w-5 h-5 text-white" />
              ) : (
                <span className="text-xs font-extrabold tracking-wider">
                  {brandTitle.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-bold text-sm tracking-wide text-white truncate">{brandTitle}</h2>
            <p className="text-[10px] text-teal-300 uppercase tracking-wider font-semibold truncate">
              {brandSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden text-slate-300 hover:text-white p-1 rounded"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-interactive text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer user summary */}
      <div className="p-4 border-t border-slate-700/80 bg-[#0d1929]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#0F766E] to-[#2563EB] flex items-center justify-center font-bold text-white text-xs shadow flex-shrink-0">
            {(currentUser?.full_name || currentUser?.email || 'U').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {currentUser?.full_name || currentUser?.email}
            </p>
            <p className="text-[10px] text-teal-300 font-medium truncate">
              {role?.replace('_', ' ')}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-slate-400 hover:text-white p-1.5 rounded-interactive hover:bg-white/10 transition"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block flex-shrink-0">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
