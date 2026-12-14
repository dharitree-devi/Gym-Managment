import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Calendar,
  Check,
  CheckCheck,
  CreditCard,
  Dumbbell,
  Info,
  QrCode,
  RefreshCw,
  Search,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  KpiCard,
  LoadingState,
} from '../../components/ui';

const CATEGORY_META = {
  SYSTEM: { label: 'System', tone: 'neutral', icon: Shield },
  MEMBERSHIP: { label: 'Membership', tone: 'teal', icon: Calendar },
  PAYMENT: { label: 'Payment', tone: 'success', icon: CreditCard },
  ATTENDANCE: { label: 'Attendance', tone: 'info', icon: QrCode },
  FITNESS: { label: 'Fitness', tone: 'warning', icon: Dumbbell },
};

function getCategoryMeta(category) {
  const key = String(category || 'SYSTEM').toUpperCase();
  return CATEGORY_META[key] || { label: key, tone: 'neutral', icon: Bell };
}

function isNotificationUnread(notification) {
  return !(notification?.is_read || notification?.read_at);
}

function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CustomerNotifications() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    notifications = [],
    searchQuery,
    setSearchQuery,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const [markingId, setMarkingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      await refreshNotifications();
    } catch (err) {
      setLiveError(err.message || 'Unable to load your notifications.');
    } finally {
      setLiveLoading(false);
    }
  }, [apiMode, currentUser, refreshNotifications]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadNotifications();
    }
  }, [apiMode, currentUser, loadNotifications]);

  // Strict defensive scoping by gym_id and user_id
  const customerNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications
      .filter((n) => n.gym_id === currentUser.gym_id && n.user_id === currentUser.id)
      .sort((a, b) => {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        if (Number.isFinite(diff) && diff !== 0) return diff;
        return Number(b.id || 0) - Number(a.id || 0);
      });
  }, [notifications, currentUser]);

  const unreadCount = useMemo(
    () => customerNotifications.filter((n) => isNotificationUnread(n)).length,
    [customerNotifications]
  );
  const readCount = customerNotifications.length - unreadCount;
  const latestNotification = customerNotifications[0] || null;

  const effectiveQuery = (localSearch || searchQuery || '').trim().toLowerCase();

  const filteredNotifications = useMemo(() => {
    return customerNotifications.filter((n) => {
      const unread = isNotificationUnread(n);
      if (statusFilter === 'UNREAD' && !unread) return false;
      if (statusFilter === 'READ' && unread) return false;
      if (
        categoryFilter !== 'ALL' &&
        String(n.category || '').toUpperCase() !== categoryFilter
      ) {
        return false;
      }
      if (effectiveQuery) {
        const haystack = `${n.title || ''} ${n.message || ''} ${n.category || ''}`.toLowerCase();
        if (!haystack.includes(effectiveQuery)) return false;
      }
      return true;
    });
  }, [customerNotifications, statusFilter, categoryFilter, effectiveQuery]);

  const handleMarkSingleRead = async (notification) => {
    if (!isNotificationUnread(notification)) return;
    setMarkingId(notification.id);
    try {
      const res = await markNotificationRead(notification.id);
      if (res && res.ok === false) {
        toast.error(res.error?.message || 'Could not mark notification as read.');
        return;
      }
      toast.success('Notification marked as read.');
    } catch (err) {
      toast.error(err.message || 'Could not mark notification as read.');
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const res = await markAllNotificationsRead();
      if (res && res.ok === false) {
        toast.error(res.error?.message || 'Could not mark all notifications as read.');
        return;
      }
      toast.success('All your notifications were marked as read.');
    } catch (err) {
      toast.error(err.message || 'Could not mark all notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleResetFilters = () => {
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setLocalSearch('');
    if (searchQuery) setSearchQuery('');
  };

  if (isInitializing || (apiMode === 'live' && liveLoading && customerNotifications.length === 0)) {
    return <LoadingState message="Loading your notifications..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Please sign in again to view your personal notifications."
      />
    );
  }

  if (apiMode === 'live' && liveError && customerNotifications.length === 0) {
    return (
      <ErrorState
        title="Could Not Load Notifications"
        message={liveError}
        onRetry={loadNotifications}
      />
    );
  }

  const hasActiveFilters =
    statusFilter !== 'ALL' || categoryFilter !== 'ALL' || effectiveQuery.length > 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">Notifications</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Member'}
            </Badge>
            {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Personal alerts for memberships, payments, attendance check-ins, and fitness updates
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {apiMode === 'live' && (
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={liveLoading}
              onClick={loadNotifications}
            >
              Refresh
            </Button>
          )}
          {unreadCount > 0 && (
            <Button
              variant="primary"
              size="sm"
              icon={CheckCheck}
              loading={markingAll}
              onClick={handleMarkAllRead}
            >
              Mark All Read ({unreadCount})
            </Button>
          )}
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/customer')}>
            Back to Overview
          </Button>
        </div>
      </div>

      {/* Mode Banner */}
      {apiMode === 'demo' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
          <span>
            <strong className="text-[#14263D]">Demonstration Mode:</strong> Customer notifications are
            strictly isolated to your account (`gym_id` + `user_id`). No gym-wide Admin alerts or
            other members&apos; records are shown here; connect the FastAPI backend (`GET
            /api/v1/notifications/`) to receive personal alerts.
          </span>
        </div>
      )}

      {apiMode === 'live' && liveError && customerNotifications.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-card bg-red-50 border border-red-200 text-xs text-[#B91C1C]">
          <span>{liveError}</span>
          <Button size="sm" variant="secondary" onClick={loadNotifications}>
            Retry
          </Button>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Total Notifications"
          value={customerNotifications.length}
          trend="Personal inbox"
          trendTone="neutral"
          icon={Bell}
          accent="navy"
        />
        <KpiCard
          label="Unread Alerts"
          value={unreadCount}
          trend={unreadCount > 0 ? 'Needs your review' : 'All caught up'}
          trendTone={unreadCount > 0 ? 'warning' : 'success'}
          icon={Bell}
          accent="blue"
        />
        <KpiCard
          label="Read"
          value={readCount}
          trend="Reviewed messages"
          trendTone="success"
          icon={CheckCheck}
          accent="success"
        />
        <KpiCard
          label="Latest Alert"
          value={latestNotification ? getCategoryMeta(latestNotification.category).label : '—'}
          trend={
            latestNotification ? formatDateTime(latestNotification.created_at) : 'No alerts yet'
          }
          trendTone="neutral"
          icon={Calendar}
          accent="teal"
        />
      </div>

      {/* Filters & Notification List */}
      <Card
        title="My Notification Feed"
        subtitle={`Showing ${filteredNotifications.length} of ${customerNotifications.length} personal ${
          customerNotifications.length === 1 ? 'notification' : 'notifications'
        }`}
        noPadding
      >
        <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { key: 'ALL', label: `All (${customerNotifications.length})` },
              { key: 'UNREAD', label: `Unread (${unreadCount})` },
              { key: 'READ', label: `Read (${readCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-interactive text-xs font-semibold transition ${
                  statusFilter === tab.key
                    ? 'bg-[#14263D] text-white'
                    : 'bg-white text-slate-600 border border-[#E2E8F0] hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap flex-1 sm:flex-initial justify-end">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by notification category"
              className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-interactive text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="ALL">All Categories</option>
              <option value="SYSTEM">System</option>
              <option value="MEMBERSHIP">Membership</option>
              <option value="PAYMENT">Payment</option>
              <option value="ATTENDANCE">Attendance</option>
              <option value="FITNESS">Fitness</option>
            </select>

            <div className="w-full sm:w-56">
              <Input
                icon={Search}
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search title or message..."
                aria-label="Search notifications"
              />
            </div>
          </div>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={BellOff}
              title={
                hasActiveFilters
                  ? 'No notifications match your filters'
                  : 'No personal notifications yet'
              }
              description={
                hasActiveFilters
                  ? 'Try clearing your search term or switching status and category filters.'
                  : 'When your gym sends membership reminders, payment confirmations, or fitness updates to your account, they will appear here.'
              }
              action={
                hasActiveFilters ? (
                  <Button size="sm" variant="secondary" onClick={handleResetFilters}>
                    Reset Filters
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredNotifications.map((item) => {
              const unread = isNotificationUnread(item);
              const meta = getCategoryMeta(item.category);
              const CategoryIcon = meta.icon;

              return (
                <div
                  key={item.id}
                  className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition ${
                    unread ? 'bg-blue-50/40' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-card flex items-center justify-center flex-shrink-0 border ${
                        unread
                          ? 'bg-blue-50 border-blue-200 text-[#2563EB]'
                          : 'bg-slate-50 border-[#E2E8F0] text-slate-500'
                      }`}
                    >
                      <CategoryIcon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {unread && (
                          <span
                            className="w-2 h-2 rounded-full bg-[#2563EB] flex-shrink-0"
                            title="Unread"
                          />
                        )}
                        <h3 className="text-sm font-bold text-[#14263D]">{item.title}</h3>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <Badge tone={unread ? 'info' : 'neutral'}>
                          {unread ? 'Unread' : 'Read'}
                        </Badge>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {item.message}
                      </p>

                      <div className="flex items-center gap-4 flex-wrap text-[11px] text-slate-400 pt-1">
                        <span>Received: {formatDateTime(item.created_at)}</span>
                        {item.read_at && <span>Read: {formatDateTime(item.read_at)}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0 self-start sm:self-center">
                    {unread ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Check}
                        loading={markingId === item.id}
                        onClick={() => handleMarkSingleRead(item)}
                      >
                        Mark as Read
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <CheckCheck className="w-3.5 h-3.5 text-[#0F766E]" />
                        Reviewed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
