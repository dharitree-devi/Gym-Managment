import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Calendar,
  Clock,
  ArrowLeft,
  Info,
  CheckCircle2,
  ListChecks,
  Target,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { workoutsApi } from '../../api/endpoints';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  LoadingState,
  Select,
  Table,
} from '../../components/ui';

const DAY_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
  'Full Week',
];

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

function formatRestTime(restSeconds) {
  if (restSeconds === null || restSeconds === undefined) return '—';
  const num = Number(restSeconds);
  if (!Number.isFinite(num)) return '—';
  if (num === 0) return 'No rest';
  if (num >= 60 && num % 60 === 0) return `${num / 60} min`;
  return `${num} sec`;
}

export default function CustomerWorkouts() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    members = [],
    workoutPlans = [],
  } = useAuth();
  const navigate = useNavigate();

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveWorkouts, setLiveWorkouts] = useState([]);

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [dayFilter, setDayFilter] = useState('ALL');

  const loadLiveWorkouts = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      const res = await workoutsApi.list();
      setLiveWorkouts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setLiveError(err.message || 'Unable to load your assigned workout plans.');
    } finally {
      setLiveLoading(false);
    }
  }, [apiMode, currentUser]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadLiveWorkouts();
    }
  }, [apiMode, currentUser, loadLiveWorkouts]);

  const demoMemberProfile = useMemo(() => {
    if (!currentUser) return null;
    return (
      members.find(
        (m) =>
          m.user_id === currentUser.id ||
          (m.email &&
            currentUser.email &&
            m.email.toLowerCase() === currentUser.email.toLowerCase())
      ) || null
    );
  }, [members, currentUser]);

  // Strictly scope plans to the logged-in customer
  const customerPlans = useMemo(() => {
    if (apiMode === 'live') return liveWorkouts;
    if (!demoMemberProfile) return [];
    return workoutPlans.filter((w) => w.member_id === demoMemberProfile.id);
  }, [apiMode, liveWorkouts, workoutPlans, demoMemberProfile]);

  const activePlans = useMemo(
    () => customerPlans.filter((p) => p.is_active !== false),
    [customerPlans]
  );

  // Pick selected plan (default to first active plan, or first available plan)
  const selectedPlan = useMemo(() => {
    if (!customerPlans.length) return null;
    if (selectedPlanId) {
      const found = customerPlans.find((p) => String(p.id) === String(selectedPlanId));
      if (found) return found;
    }
    return activePlans[0] || customerPlans[0];
  }, [customerPlans, activePlans, selectedPlanId]);

  const sortedExercises = useMemo(() => {
    const list = selectedPlan?.exercises || [];
    return [...list].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  }, [selectedPlan]);

  const availableDays = useMemo(() => {
    const unique = Array.from(
      new Set(sortedExercises.map((ex) => ex.day_of_week || 'Unscheduled'))
    );
    return unique.sort((a, b) => {
      const idxA = DAY_ORDER.indexOf(a);
      const idxB = DAY_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [sortedExercises]);

  const filteredExercises = useMemo(() => {
    if (dayFilter === 'ALL') return sortedExercises;
    return sortedExercises.filter(
      (ex) => (ex.day_of_week || 'Unscheduled') === dayFilter
    );
  }, [sortedExercises, dayFilter]);

  const totalExercisesCount = useMemo(
    () => customerPlans.reduce((sum, p) => sum + (p.exercises?.length || 0), 0),
    [customerPlans]
  );

  const scheduledDaysCount = useMemo(() => {
    const days = new Set();
    activePlans.forEach((p) => {
      (p.exercises || []).forEach((ex) => {
        if (ex.day_of_week) days.add(ex.day_of_week);
      });
    });
    return days.size;
  }, [activePlans]);

  if (isInitializing || (apiMode === 'live' && liveLoading)) {
    return <LoadingState message="Loading your assigned workout plans..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Please sign in again to view your workout plans."
      />
    );
  }

  if (apiMode === 'live' && liveError) {
    return (
      <ErrorState
        title="Could Not Load Workout Plans"
        message={liveError}
        onRetry={loadLiveWorkouts}
      />
    );
  }

  const exerciseColumns = [
    {
      key: 'exercise_name',
      header: 'Exercise',
      render: (ex) => (
        <p className="font-bold text-[#14263D]">{ex.exercise_name}</p>
      ),
    },
    {
      key: 'day_of_week',
      header: 'Schedule Day',
      render: (ex) =>
        ex.day_of_week ? (
          <Badge tone="info">
            <Calendar className="w-3 h-3" />
            <span>{ex.day_of_week}</span>
          </Badge>
        ) : (
          <span className="text-[11px] text-slate-400 italic">Flexible</span>
        ),
    },
    {
      key: 'sets',
      header: 'Sets',
      render: (ex) => <span className="font-semibold text-[#14263D]">{ex.sets}</span>,
    },
    {
      key: 'reps',
      header: 'Reps / Duration',
      render: (ex) => <Badge tone="teal">{ex.reps}</Badge>,
    },
    {
      key: 'rest_seconds',
      header: 'Rest Time',
      render: (ex) => (
        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>{formatRestTime(ex.rest_seconds)}</span>
        </span>
      ),
    },
    {
      key: 'notes',
      header: 'Workout Instructions',
      render: (ex) => (
        <p className="text-xs text-slate-600 max-w-sm">
          {ex.notes || 'Follow standard form and controlled tempo.'}
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">My Workouts</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Member'}
            </Badge>
            {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            View your assigned workout plans, weekly schedule, sets, reps, rest intervals, and coaching notes
          </p>
        </div>

        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/customer')}>
          Back to Overview
        </Button>
      </div>

      {/* Mode Notice */}
      {apiMode === 'demo' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
          <span>
            <strong className="text-[#14263D]">Demonstration Mode:</strong> No workout plans exist in
            local demo storage yet. Assigned plans from FastAPI (`GET /api/v1/workouts/`) will
            appear here when connected to the live backend.
          </span>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Assigned Plans"
          value={customerPlans.length}
          trend={customerPlans.length > 0 ? 'Personal routines' : 'None assigned yet'}
          trendTone={customerPlans.length > 0 ? 'success' : 'neutral'}
          icon={Dumbbell}
          accent="blue"
        />
        <KpiCard
          label="Active Plans"
          value={activePlans.length}
          trend={activePlans.length > 0 ? 'Current focus' : 'No active routine'}
          trendTone={activePlans.length > 0 ? 'success' : 'neutral'}
          icon={CheckCircle2}
          accent="success"
        />
        <KpiCard
          label="Total Exercises"
          value={totalExercisesCount}
          trend="Across assigned plans"
          trendTone="neutral"
          icon={ListChecks}
          accent="teal"
        />
        <KpiCard
          label="Training Days"
          value={scheduledDaysCount}
          trend="Scheduled weekly days"
          trendTone="neutral"
          icon={Calendar}
          accent="navy"
        />
      </div>

      {/* Empty State when Customer has no assigned workout plans */}
      {customerPlans.length === 0 ? (
        <Card title="Assigned Workout Plans" subtitle="Personal routines from your trainer or gym">
          <EmptyState
            icon={Dumbbell}
            title="No workout plans assigned yet"
            description="Once your trainer or gym administrator assigns a workout plan to your member profile, your weekly schedule and exercise instructions will appear here."
            actionLabel="Back to Overview"
            onAction={() => navigate('/customer')}
          />
        </Card>
      ) : (
        <>
          {/* Selected Plan Details */}
          <Card
            title={selectedPlan.title}
            subtitle={`Updated ${formatDisplayDate(selectedPlan.updated_at || selectedPlan.created_at)}`}
            action={
              <div className="flex flex-wrap items-center gap-2">
                {customerPlans.length > 1 && (
                  <div className="w-56">
                    <Select
                      value={String(selectedPlan.id)}
                      onChange={(e) => {
                        setSelectedPlanId(e.target.value);
                        setDayFilter('ALL');
                      }}
                      options={customerPlans.map((p) => ({
                        value: String(p.id),
                        label: p.title,
                      }))}
                    />
                  </div>
                )}
                <Badge tone={selectedPlan.is_active ? 'success' : 'danger'} dot>
                  {selectedPlan.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Workout Goal &amp; Instructions</span>
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {selectedPlan.goal || 'No specific plan notes provided by your trainer.'}
                </p>
              </div>

              <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Schedule Overview
                </p>
                <p className="text-xs text-slate-700">
                  Exercises:{' '}
                  <strong className="text-[#14263D]">{sortedExercises.length}</strong>
                </p>
                <p className="text-xs text-slate-700">
                  Days:{' '}
                  <strong className="text-[#0F766E]">
                    {availableDays.length > 0 ? availableDays.join(', ') : 'Flexible'}
                  </strong>
                </p>
              </div>
            </div>
          </Card>

          {/* Weekly Schedule & Exercises Table */}
          <Card
            title="Weekly Workout Schedule & Exercises"
            subtitle={`Showing ${filteredExercises.length} of ${sortedExercises.length} exercises`}
            noPadding
            action={
              availableDays.length > 0 && (
                <div className="w-44">
                  <Select
                    value={dayFilter}
                    onChange={(e) => setDayFilter(e.target.value)}
                    options={[
                      { value: 'ALL', label: 'All Days' },
                      ...availableDays.map((day) => ({ value: day, label: day })),
                    ]}
                  />
                </div>
              )
            }
          >
            <Table
              columns={exerciseColumns}
              data={filteredExercises}
              emptyTitle={
                sortedExercises.length === 0
                  ? 'No exercises added to this plan yet'
                  : 'No exercises scheduled for this day'
              }
              emptyDescription={
                sortedExercises.length === 0
                  ? 'Your trainer has created the plan shell and will add exercises soon.'
                  : 'Select All Days to view the rest of your weekly workout schedule.'
              }
              emptyActionLabel={sortedExercises.length > 0 ? 'Show All Days' : undefined}
              onEmptyAction={sortedExercises.length > 0 ? () => setDayFilter('ALL') : undefined}
            />
          </Card>
        </>
      )}
    </div>
  );
}
