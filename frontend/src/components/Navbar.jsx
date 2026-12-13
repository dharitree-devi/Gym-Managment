import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Menu,
  CheckCheck,
  LogOut,
  Settings,
  UserCheck,
  ChevronDown,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge } from './ui';

export default function Navbar({ onOpenMobileMenu }) {
  const {
    currentUser,
    activeGym,
    apiMode,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    searchQuery,
    setSearchQuery,
    logout,
  } = useAuth();

  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications.filter((n) => !(n.is_read || n.read_at)).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const settingsPath =
    currentUser?.role === 'SUPER_ADMIN' ? '/super-admin/settings' : '/gym-admin/settings';

  return (
    <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-4 flex-shrink-0">
      {/* Left: Mobile hamburger + Global search */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-interactive text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search gyms, members, trainers, logs..."
            className="w-full pl-9 pr-8 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-interactive text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right: Mode badge + Notifications + Profile dropdown */}
      <div className="flex items-center gap-3 sm:gap-5">
        <div className="hidden md:block">
          <Badge tone={apiMode === 'live' ? 'success' : 'info'} dot>
            {apiMode === 'live' ? 'Live FastAPI' : 'Demo Workspace'}
          </Badge>
        </div>

        {/* Notifications popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((p) => !p);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-interactive text-slate-600 hover:bg-slate-100 hover:text-[#2563EB] transition"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-[#B91C1C] text-white text-[10px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-card shadow-xl border border-[#E2E8F0] z-40 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                <span className="text-xs font-bold text-[#14263D]">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                {notifications.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className={`w-full text-left p-3.5 hover:bg-slate-50 transition flex items-start gap-2.5 ${
                        !(n.is_read || n.read_at) ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          !(n.is_read || n.read_at) ? 'bg-[#2563EB]' : 'bg-slate-300'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#14263D]">{n.title}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">{n.message}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
              {currentUser?.role === 'CUSTOMER' && (
                <div className="px-4 py-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC]">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/customer/notifications');
                    }}
                    className="w-full text-center text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    View All Notifications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile menu */}
        <div className="relative border-l pl-3 sm:pl-5 border-[#E2E8F0]" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 text-left rounded-interactive p-1 hover:bg-slate-50 transition"
          >
            <div className="w-9 h-9 rounded-full bg-[#14263D] text-white flex items-center justify-center text-xs font-bold border-2 border-[#2563EB]">
              {(currentUser?.full_name || currentUser?.email || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-bold text-[#14263D] leading-tight">
                {currentUser?.full_name || 'Account'}
              </p>
              <p className="text-[10px] text-slate-500 leading-tight">
                {currentUser?.role === 'SUPER_ADMIN'
                  ? 'Super Admin'
                  : activeGym?.name || currentUser?.role}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-card shadow-xl border border-[#E2E8F0] z-40 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <p className="text-xs font-bold text-[#14263D] truncate">{currentUser?.full_name}</p>
                <p className="text-[11px] text-slate-500 truncate">{currentUser?.email}</p>
                <div className="mt-2">
                  <Badge tone="teal">{currentUser?.role}</Badge>
                </div>
              </div>
              <div className="p-1.5">
                {(currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'GYM_ADMIN') && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(settingsPath);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-interactive"
                  >
                    <Settings className="w-4 h-4 text-slate-500" />
                    <span>{currentUser?.role === 'SUPER_ADMIN' ? 'Platform Settings' : 'Gym Profile & Logo'}</span>
                  </button>
                )}
                <div className="flex items-center gap-2.5 px-3 py-2 text-[11px] text-slate-500">
                  <UserCheck className="w-4 h-4 text-[#0F766E]" />
                  <span>
                    Tenant: {currentUser?.gym_id ? `Gym #${currentUser.gym_id}` : 'Platform Root'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-red-50 rounded-interactive mt-1"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
