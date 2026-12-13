import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  CalendarClock,
  QrCode,
  Scale,
  Dumbbell,
  Apple,
  TrendingUp,
  UserCheck,
  Mail,
  Phone,
  Clock,
  CheckCircle2,
  Info,
  Sparkles,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  attendanceApi,
  dietsApi,
  membershipPlansApi,
  membershipsApi,
  paymentsApi,
  progressApi,
  trainerAssignmentsApi,
  workoutsApi,
} from '../../api/endpoints';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  LoadingState,
} from '../../components/ui';

const DEFAULT_PLAN_CURRENCY = 'INR';

const EMPTY_LIVE_DATA = {
  memberships: [],
  plans: [],
  payments: [],
  attendance: [],
  workouts: [],
  diets: [],
  progress: [],
  assignments: [],
};

function formatCurrency(amount, currency = DEFAULT_PLAN_CURRENCY) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  const code = String(currency || DEFAULT_PLAN_CURRENCY).trim().toUpperCase();
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${code} ${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

function formatDisplayDate(dateInput) {
  if (!dateInput) return '—';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function computeDaysRemaining(endDateInput) {
  if (!endDateInput) return null;
  const parsed = new Date(endDateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return Math.round((expiryStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
}

export default function CustomerDashboard() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    members = [],
    trainers = [],
    plans = [],
    attendance = [],
    payments = [],
    workoutPlans = [],
    dietPlans = [],
    progressLogs = [],
  } = useAuth();
  const navigate = useNavigate();

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [livePartialWarning, setLivePartialWarning] = useState('');
  const [liveData, setLiveData] = useState(EMPTY_LIVE_DATA);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadLiveOverview = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    const reqId = ++requestIdRef.current;
    setLiveLoading(true);
    setLiveError('');
    setLivePartialWarning('');

    const results = await Promise.allSettled([
      membershipsApi.list(),
      membershipPlansApi.list(true),
      paymentsApi.list(),
      attendanceApi.list(),
      workoutsApi.list(),
      dietsApi.list(),
      progressApi.list(),
      trainerAssignmentsApi.list(),
    ]);

    if (!mountedRef.current || requestIdRef.current !== reqId) return;

    const failed = results.filter((r) => r.status === 'rejected');
    if (failed.length === results.length) {
      setLiveData(EMPTY_LIVE_DATA);
      setLiveError(
        failed[0]?.reason?.message || 'Unable to load your customer dashboard data.'
      );
      setLiveLoading(false);
      return;
    }

    const extractArray = (res) =>
      res.status === 'fulfilled' && Array.isArray(res.value?.data) ? res.value.data : [];

    setLiveData({
      memberships: extractArray(results[0]),
      plans: extractArray(results[1]),
      payments: extractArray(results[2]),
      attendance: extractArray(results[3]),
      workouts: extractArray(results[4]),
      diets: extractArray(results[5]),
      progress: extractArray(results[6]),
      assignments: extractArray(results[7]),
    });

    if (failed.length > 0) {
      setLivePartialWarning(
        failed[0]?.reason?.message ||
          'Some dashboard sections could not be synced from the server.'
      );
    }
    setLiveLoading(false);
  }, [apiMode, currentUser]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadLiveOverview();
    } else {
      requestIdRef.current += 1;
      setLiveLoading(false);
      setLiveError('');
      setLivePartialWarning('');
      setLiveData(EMPTY_LIVE_DATA);
    }
  }, [apiMode, currentUser, loadLiveOverview]);

  const demoMemberProfile = useMemo(() => {
    if (apiMode !== 'demo' || !currentUser) return null;
    return (
      members.find(
        (m) =>
          m.user_id === currentUser.id ||
          (m.email &&
            currentUser.email &&
            m.email.toLowerCase() === currentUser.email.toLowerCase())
      ) || null
    );
  }, [apiMode, members, currentUser]);

  const liveMemberId = useMemo(() => {
    if (apiMode !== 'live') return null;
    return (
      liveData.memberships[0]?.member_id ??
      liveData.payments[0]?.member_id ??
      liveData.attendance[0]?.member_id ??
      liveData.workouts[0]?.member_id ??
      liveData.diets[0]?.member_id ??
      liveData.progress[0]?.member_id ??
      liveData.assignments[0]?.member_id ??
      null
    );
  }, [apiMode, liveData]);

  const currentMembership = useMemo(() => {
    if (apiMode === 'live') {
      const preferred =
        liveData.memberships.find((m) => m.status === 'ACTIVE') ||
        liveData.memberships[0] ||
        null;
      if (!preferred) return null;
      const matchedPlan = liveData.plans.find((p) => p.id === preferred.plan_id) || null;
      return {
        planName: matchedPlan?.name || `Plan #${preferred.plan_id}`,
        status: preferred.status,
        isActive: preferred.status === 'ACTIVE',
        startDate: preferred.start_at,
        endDate: preferred.end_at,
        price: preferred.price_snapshot ?? matchedPlan?.price ?? null,
        currency: DEFAULT_PLAN_CURRENCY,
      };
    }

    if (!demoMemberProfile) return null;
    const matchedPlan = plans.find((p) => p.name === demoMemberProfile.membership_plan) || null;
    return {
      planName: demoMemberProfile.membership_plan,
      status: demoMemberProfile.is_active ? 'ACTIVE' : 'INACTIVE',
      isActive: Boolean(demoMemberProfile.is_active),
      startDate: demoMemberProfile.membership_start,
      endDate: demoMemberProfile.membership_end,
      price: matchedPlan?.price ?? null,
      currency: matchedPlan?.currency || DEFAULT_PLAN_CURRENCY,
    };
  }, [apiMode, liveData, demoMemberProfile, plans]);

  const assignedTrainerState = useMemo(() => {
    if (apiMode === 'live') {
      const activeAssignment =
        liveData.assignments.find((a) => a.is_active !== false) || null;
      if (!activeAssignment) return { status: 'unassigned', assignment: null, trainer: null };
      return { status: 'restricted', assignment: activeAssignment, trainer: null };
    }

    if (!demoMemberProfile?.trainer_id) {
      return { status: 'unassigned', assignment: null, trainer: null };
    }
    const found = trainers.find((t) => t.id === demoMemberProfile.trainer_id) || null;
    return found
      ? { status: 'resolved', assignment: null, trainer: found }
      : { status: 'unassigned', assignment: null, trainer: null };
  }, [apiMode, liveData.assignments, demoMemberProfile, trainers]);

  const memberAttendance = useMemo(() => {
    const source =
      apiMode === 'live'
        ? liveData.attendance
        : demoMemberProfile
        ? attendance.filter((a) => a.member_id === demoMemberProfile.id)
        : [];
    return [...source].sort(
      (a, b) => new Date(b.check_in_at).getTime() - new Date(a.check_in_at).getTime()
    );
  }, [apiMode, liveData.attendance, attendance, demoMemberProfile]);

  const attendanceThisMonth = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    return memberAttendance.filter((a) => {
      const d = new Date(a.check_in_at);
      return (
        !Number.isNaN(d.getTime()) &&
        d.getFullYear() === currentYear &&
        d.getMonth() === currentMonth
      );
    }).length;
  }, [memberAttendance]);

  const memberPayments = useMemo(() => {
    const source =
      apiMode === 'live'
        ? liveData.payments
        : demoMemberProfile
        ? payments.filter((p) => p.member_id === demoMemberProfile.id)
        : [];
    return [...source].sort(
      (a, b) =>
        new Date(b.paid_at || b.created_at || 0).getTime() -
        new Date(a.paid_at || a.created_at || 0).getTime()
    );
  }, [apiMode, liveData.payments, payments, demoMemberProfile]);

  const memberWorkouts = useMemo(() => {
    if (apiMode === 'live') {
      return liveData.workouts.filter((w) => w.is_active !== false);
    }
    if (!demoMemberProfile) return [];
    return workoutPlans.filter((w) => w.member_id === demoMemberProfile.id && w.is_active !== false);
  }, [apiMode, liveData.workouts, workoutPlans, demoMemberProfile]);

  const memberDiets = useMemo(() => {
    if (apiMode === 'live') {
      return liveData.diets.filter((d) => d.is_active !== false);
    }
    if (!demoMemberProfile) return [];
    return dietPlans.filter((d) => d.member_id === demoMemberProfile.id && d.is_active !== false);
  }, [apiMode, liveData.diets, dietPlans, demoMemberProfile]);

  const memberProgress = useMemo(() => {
    const source =
      apiMode === 'live'
        ? liveData.progress
        : demoMemberProfile
        ? progressLogs.filter((p) => p.member_id === demoMemberProfile.id)
        : [];
    return [...source].sort((a, b) => {
      const diff = new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime();
      if (diff !== 0) return diff;
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [apiMode, liveData.progress, progressLogs, demoMemberProfile]);

  if (isInitializing || (apiMode === 'live' && liveLoading)) {
    return <LoadingState message="Loading your member workspace..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Unable to load your customer profile. Please sign in again."
      />
    );
  }

  if (apiMode === 'live' && liveError) {
    return (
      <ErrorState
        title="Could Not Load Customer Overview"
        message={liveError}
        onRetry={loadLiveOverview}
      />
    );
  }

  const daysRemaining = computeDaysRemaining(currentMembership?.endDate);
  const membershipIsActive =
    Boolean(currentMembership?.isActive) && (daysRemaining === null || daysRemaining >= 0);

  const daysRemainingLabel =
    daysRemaining === null
      ? '—'
      : daysRemaining < 0
      ? 'Expired'
      : daysRemaining === 0
      ? '0 days'
      : `${daysRemaining} days`;

  const daysRemainingTrend =
    daysRemaining === null
      ? 'No expiry date'
      : daysRemaining < 0
      ? `Expired ${Math.abs(daysRemaining)}d ago`
      : daysRemaining <= 7
      ? 'Renew soon'
      : `Until ${formatDisplayDate(currentMembership?.endDate)}`;

  const latestProgress = memberProgress[0] || null;
  const previousProgress = memberProgress[1] || null;
  const weightDelta =
    latestProgress && previousProgress
      ? Math.round((Number(latestProgress.weight_kg) - Number(previousProgress.weight_kg)) * 10) / 10
      : null;

  const quickActions = [
    {
      label: 'My Workouts',
      description: 'View assigned routines & exercises',
      icon: Dumbbell,
      variant: 'primary',
      to: '/customer/workouts',
    },
    {
      label: 'My Diet Plan',
      description: 'Check daily meals & calorie targets',
      icon: Apple,
      variant: 'teal',
      to: '/customer/diets',
    },
    {
      label: 'Track Progress',
      description: 'Review body weight & measurements',
      icon: TrendingUp,
      variant: 'navy',
      to: '/customer/progress',
    },
    {
      label: 'QR Check-In',
      description: 'Generate gym entry pass & history',
      icon: QrCode,
      variant: 'secondary',
      to: '/customer/attendance',
    },
    {
      label: 'Notifications',
      description: 'Alerts, payment & gym updates',
      icon: Bell,
      variant: 'secondary',
      to: '/customer/notifications',
    },
    {
      label: 'Membership & Payments',
      description: 'Plan validity & payment receipts',
      icon: CreditCard,
      variant: 'secondary',
      to: '/customer/membership',
    },
  ];

  const customerName =
    (apiMode === 'demo' ? demoMemberProfile?.full_name : null) ||
    currentUser.full_name ||
    currentUser.email;
  const customerEmail =
    (apiMode === 'demo' ? demoMemberProfile?.email : null) || currentUser.email;
  const customerPhone =
    (apiMode === 'demo' ? demoMemberProfile?.phone : null) || currentUser.phone || 'Not provided';
  const memberIdentifierLabel =
    apiMode === 'demo'
      ? demoMemberProfile?.member_code
        ? `Member ID: ${demoMemberProfile.member_code} · `
        : ''
      : liveMemberId
      ? `Member #${liveMemberId} · `
      : '';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {activeGym?.logo_url ? (
            <img
              src={activeGym.logo_url}
              alt={activeGym.name}
              className="w-12 h-12 rounded-card object-cover border border-[#E2E8F0] bg-white shadow-xs"
            />
          ) : (
            <div className="w-12 h-12 rounded-card bg-[#14263D] text-white flex items-center justify-center font-bold text-sm shadow-xs">
              {(activeGym?.name || 'JG').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-[#14263D]">
                Welcome back, {customerName}
              </h1>
              <Badge tone="teal" dot>
                {activeGym?.name || 'Gym Member'}
              </Badge>
              {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {memberIdentifierLabel}
              {activeGym?.address || 'Track your membership, fitness plans, and gym check-ins'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {apiMode === 'live' && (
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={loadLiveOverview}
            >
              Refresh
            </Button>
          )}
          <Button
            variant="secondary"
            icon={QrCode}
            onClick={() => navigate('/customer/attendance')}
          >
            QR Check-In
          </Button>
          <Button
            variant="teal"
            icon={CreditCard}
            onClick={() => navigate('/customer/membership')}
          >
            Membership &amp; Payments
          </Button>
        </div>
      </div>

      {/* Live Mode Partial Sync Notice */}
      {apiMode === 'live' && livePartialWarning && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-card bg-amber-50 border border-amber-200 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#D97706] flex-shrink-0" />
            <span>{livePartialWarning}</span>
          </div>
          <Button size="sm" variant="secondary" onClick={loadLiveOverview}>
            Retry
          </Button>
        </div>
      )}

      {/* Demonstration Data Notice */}
      {apiMode === 'demo' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
          <span>
            <strong className="text-[#14263D]">Demonstration Mode:</strong> Displaying existing local
            demo member, trainer, attendance, and payment records. Sections without demo records
            display empty states until live Customer APIs are connected.
          </span>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Membership Status"
          value={
            currentMembership
              ? membershipIsActive
                ? 'Active'
                : currentMembership.status || 'Inactive'
              : 'No Plan'
          }
          trend={currentMembership?.planName || 'No active plan'}
          trendTone={membershipIsActive ? 'success' : 'warning'}
          icon={CreditCard}
          accent="blue"
          onClick={() => navigate('/customer/membership')}
        />
        <KpiCard
          label="Days Remaining"
          value={daysRemainingLabel}
          trend={daysRemainingTrend}
          trendTone={
            daysRemaining === null
              ? 'neutral'
              : daysRemaining < 0
              ? 'danger'
              : daysRemaining <= 7
              ? 'warning'
              : 'success'
          }
          icon={CalendarClock}
          accent="teal"
        />
        <KpiCard
          label="Attendance This Month"
          value={attendanceThisMonth}
          trend={`${memberAttendance.length} total check-ins`}
          trendTone="success"
          icon={QrCode}
          accent="navy"
          onClick={() => navigate('/customer/attendance')}
        />
        <KpiCard
          label="Latest Weight"
          value={latestProgress ? `${latestProgress.weight_kg} kg` : 'No logs yet'}
          trend={
            weightDelta !== null
              ? `${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg change`
              : latestProgress
              ? formatDisplayDate(latestProgress.logged_at)
              : 'No progress records'
          }
          trendTone={latestProgress ? 'success' : 'neutral'}
          icon={Scale}
          accent="success"
          onClick={() => navigate('/customer/progress')}
        />
      </div>

      {/* Profile & Membership Summary + Assigned Trainer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title="Customer Profile & Membership Summary"
          subtitle={
            apiMode === 'demo' && demoMemberProfile?.member_code
              ? `${demoMemberProfile.member_code} · ${activeGym?.name || 'Gym Tenant'}`
              : liveMemberId
              ? `Member #${liveMemberId} · ${activeGym?.name || 'Gym Tenant'}`
              : 'Account details from your active session'
          }
          action={
            currentMembership && (
              <Badge tone={membershipIsActive ? 'success' : 'danger'} dot>
                {membershipIsActive ? 'Active Membership' : currentMembership.status || 'Inactive'}
              </Badge>
            )
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Member Details
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <UserCheck className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
                <span className="font-bold text-[#14263D]">{customerName}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Mail className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
                <span className="truncate">{customerEmail}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Phone className="w-4 h-4 text-slate-500 flex-shrink-0" />
                <span>{customerPhone}</span>
              </div>
            </div>

            <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Current Plan &amp; Expiry
              </p>
              {currentMembership ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#14263D]">
                      {currentMembership.planName}
                    </span>
                    {currentMembership.price != null && (
                      <Badge tone="info">
                        {formatCurrency(
                          currentMembership.price,
                          currentMembership.currency || DEFAULT_PLAN_CURRENCY
                        )}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    Start:{' '}
                    <strong className="text-[#14263D]">
                      {formatDisplayDate(currentMembership.startDate)}
                    </strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Expiry:{' '}
                    <strong className="text-[#14263D]">
                      {formatDisplayDate(currentMembership.endDate)}
                    </strong>
                    {daysRemaining !== null && daysRemaining >= 0 && (
                      <span className="text-[#0F766E] font-semibold ml-1.5">
                        ({daysRemaining} days left)
                      </span>
                    )}
                  </p>
                  {memberPayments[0] && (
                    <p className="text-[11px] text-slate-500">
                      Last payment:{' '}
                      {formatCurrency(
                        memberPayments[0].amount,
                        memberPayments[0].currency || DEFAULT_PLAN_CURRENCY
                      )}{' '}
                      via {memberPayments[0].payment_method} ({memberPayments[0].status})
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  {apiMode === 'live'
                    ? 'No active membership subscription found for your account yet.'
                    : 'No member profile linked in local demo records yet.'}
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card
          title="Assigned Trainer"
          subtitle="Optional 1-on-1 coaching assignment"
          action={
            assignedTrainerState.status !== 'unassigned' ? (
              <Badge tone="teal" dot>
                Assigned
              </Badge>
            ) : (
              <Badge tone="neutral">Optional</Badge>
            )
          }
        >
          {assignedTrainerState.status === 'resolved' ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#14263D] to-[#0F766E] text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {assignedTrainerState.trainer.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#14263D] truncate">
                    {assignedTrainerState.trainer.full_name}
                  </p>
                  <p className="text-[11px] text-[#0F766E] font-semibold truncate">
                    {assignedTrainerState.trainer.specialization || 'Fitness Coach'}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs text-slate-600">
                <p>
                  Experience:{' '}
                  <strong className="text-[#14263D]">
                    {assignedTrainerState.trainer.experience_years ?? 0} years
                  </strong>
                </p>
                <p className="truncate">Email: {assignedTrainerState.trainer.email}</p>
                <p>Phone: {assignedTrainerState.trainer.phone || '—'}</p>
              </div>
            </div>
          ) : assignedTrainerState.status === 'restricted' ? (
            <div className="space-y-3">
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs text-slate-600">
                <p className="font-bold text-[#14263D]">Trainer information unavailable</p>
                <p className="text-[11px] text-slate-500">
                  Your account has an active trainer assignment, but full trainer contact details
                  are not exposed by the customer assignment endpoint.
                </p>
                <p>
                  Trainer ID:{' '}
                  <strong className="text-[#14263D]">
                    #{assignedTrainerState.assignment.trainer_id}
                  </strong>
                </p>
                <p>
                  Assigned:{' '}
                  <strong className="text-[#14263D]">
                    {formatDisplayDate(assignedTrainerState.assignment.assigned_at)}
                  </strong>
                </p>
                {assignedTrainerState.assignment.notes && (
                  <p className="text-[11px] text-slate-500">
                    Notes: {assignedTrainerState.assignment.notes}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Dumbbell}
              title="No trainer assigned yet"
              description="You can still use QR check-ins, view memberships, and track your own progress anytime."
            />
          )}
        </Card>
      </div>

      {/* Workout, Diet, Attendance & Progress Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Workout Plan Summary"
          subtitle="Your active training routine"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/customer/workouts')}
            >
              View All
            </Button>
          }
        >
          {memberWorkouts.length > 0 ? (
            <div className="space-y-3">
              {memberWorkouts.slice(0, 2).map((plan) => (
                <div
                  key={plan.id}
                  className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#14263D]">{plan.title}</p>
                    <Badge tone="info">
                      {plan.exercises?.length || 0} exercises
                    </Badge>
                  </div>
                  {plan.goal && <p className="text-[11px] text-slate-500 mt-1">{plan.goal}</p>}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Dumbbell}
              title="No workout plan assigned yet"
              description="Once your trainer or gym admin creates a workout plan for you, it will appear here."
            />
          )}
        </Card>

        <Card
          title="Diet Plan Summary"
          subtitle="Daily nutrition & calorie guidance"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/customer/diets')}
            >
              View All
            </Button>
          }
        >
          {memberDiets.length > 0 ? (
            <div className="space-y-3">
              {memberDiets.slice(0, 2).map((plan) => (
                <div
                  key={plan.id}
                  className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#14263D]">{plan.title}</p>
                    {plan.daily_calories && (
                      <Badge tone="teal">{plan.daily_calories} kcal/day</Badge>
                    )}
                  </div>
                  {plan.notes && <p className="text-[11px] text-slate-500 mt-1">{plan.notes}</p>}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Apple}
              title="No diet plan assigned yet"
              description="Nutrition plans and meal schedules assigned to your profile will appear here."
            />
          )}
        </Card>

        <Card
          title="Recent Attendance Summary"
          subtitle={`Filtered to ${customerName} (${memberAttendance.length} recorded visits)`}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/customer/attendance')}
            >
              Open QR Pass
            </Button>
          }
        >
          {memberAttendance.length > 0 ? (
            <div className="space-y-3">
              {memberAttendance.slice(0, 3).map((record) => {
                const isCheckedIn = record.status === 'CHECKED_IN';
                return (
                  <div
                    key={record.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-interactive flex items-center justify-center flex-shrink-0 ${
                          isCheckedIn
                            ? 'bg-teal-50 text-[#0F766E]'
                            : 'bg-green-50 text-[#15803D]'
                        }`}
                      >
                        {isCheckedIn ? (
                          <Clock className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#14263D]">
                          {formatDisplayDate(record.check_in_at)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          In:{' '}
                          {new Date(record.check_in_at).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {record.check_out_at
                            ? ` · Out: ${new Date(record.check_out_at).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <Badge tone={isCheckedIn ? 'teal' : 'success'} dot>
                      {record.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={QrCode}
              title="No attendance records yet"
              description="Generate a QR check-in pass at the front desk to start tracking your gym visits."
            />
          )}
        </Card>

        <Card
          title="Progress Summary"
          subtitle="Weight & body measurement history"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/customer/progress')}
            >
              View Progress
            </Button>
          }
        >
          {latestProgress ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Weight</p>
                <p className="text-base font-extrabold text-[#14263D] mt-0.5">
                  {latestProgress.weight_kg} kg
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Body Fat</p>
                <p className="text-base font-extrabold text-[#0F766E] mt-0.5">
                  {latestProgress.body_fat_pct != null ? `${latestProgress.body_fat_pct}%` : '—'}
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Chest</p>
                <p className="text-base font-extrabold text-[#2563EB] mt-0.5">
                  {latestProgress.chest_cm != null ? `${latestProgress.chest_cm} cm` : '—'}
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Waist</p>
                <p className="text-base font-extrabold text-[#D97706] mt-0.5">
                  {latestProgress.waist_cm != null ? `${latestProgress.waist_cm} cm` : '—'}
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No progress logs recorded yet"
              description="Log your weight and body measurements to visualize your fitness journey over time."
            />
          )}
        </Card>
      </div>

      {/* Quick Action Cards */}
      <Card
        title="Quick Actions"
        subtitle="Jump to your member fitness, attendance, and membership tools"
        action={<Sparkles className="w-4 h-4 text-[#0F766E]" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.to)}
                className="text-left p-4 rounded-interactive bg-[#F8FAFC] hover:bg-white border border-[#E2E8F0] hover:border-[#2563EB] hover:shadow-sm transition flex flex-col justify-between gap-3 group"
              >
                <div className="w-9 h-9 rounded-interactive bg-white border border-[#E2E8F0] group-hover:border-[#2563EB]/30 flex items-center justify-center text-[#14263D] group-hover:text-[#2563EB] transition">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#14263D]">{item.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
