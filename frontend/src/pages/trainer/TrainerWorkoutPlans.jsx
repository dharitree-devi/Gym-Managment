import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Plus,
  Search,
  Edit3,
  Power,
  Trash2,
  ListChecks,
  Users,
  ArrowLeft,
  Info,
  Clock,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  KpiCard,
  Modal,
  Select,
  Table,
  Textarea,
} from '../../components/ui';

/**
 * Demonstration assigned-member options and workout plans for Trainer UI development.
 * Field names align with WorkoutPlanOut / WorkoutExerciseOut contracts.
 * No live backend API calls are made on this page yet.
 */
const DEMO_MEMBER_OPTIONS = [
  { id: 1, member_code: 'FPG-001', full_name: 'Rahul Sharma' },
  { id: 2, member_code: 'FPG-002', full_name: 'Priya Singh' },
  { id: 3, member_code: 'FPG-006', full_name: 'Karan Mohanty' },
  { id: 4, member_code: 'FPG-008', full_name: 'Ananya Das' },
  { id: 5, member_code: 'FPG-011', full_name: 'Suresh Nayak' },
];

const DAY_OPTIONS = [
  { value: 'Monday', label: 'Monday' },
  { value: 'Tuesday', label: 'Tuesday' },
  { value: 'Wednesday', label: 'Wednesday' },
  { value: 'Thursday', label: 'Thursday' },
  { value: 'Friday', label: 'Friday' },
  { value: 'Saturday', label: 'Saturday' },
  { value: 'Full Week', label: 'Full Week' },
];

const INITIAL_DEMO_WORKOUT_PLANS = [
  {
    id: 301,
    member_id: 1,
    member_code: 'FPG-001',
    member_name: 'Rahul Sharma',
    title: 'Hypertrophy Upper/Lower Split',
    goal: 'Lean Muscle Gain · Progressive overload on compound lifts',
    is_active: true,
    updated_at: '2026-12-13T08:30:00Z',
    exercises: [
      {
        id: 3001,
        exercise_name: 'Barbell Bench Press',
        day_of_week: 'Monday',
        sets: 4,
        reps: '8-10',
        rest_seconds: 90,
        notes: 'Control eccentric 2s; keep shoulder blades retracted.',
        sort_order: 1,
      },
      {
        id: 3002,
        exercise_name: 'Incline Dumbbell Press',
        day_of_week: 'Monday',
        sets: 3,
        reps: '10-12',
        rest_seconds: 75,
        notes: '30-degree bench angle.',
        sort_order: 2,
      },
      {
        id: 3003,
        exercise_name: 'Barbell Back Squat',
        day_of_week: 'Tuesday',
        sets: 4,
        reps: '6-8',
        rest_seconds: 120,
        notes: 'Brace core before descent; full depth.',
        sort_order: 3,
      },
      {
        id: 3004,
        exercise_name: 'Romanian Deadlift',
        day_of_week: 'Tuesday',
        sets: 3,
        reps: '8-10',
        rest_seconds: 90,
        notes: 'Focus on hamstring stretch and neutral spine.',
        sort_order: 4,
      },
    ],
  },
  {
    id: 302,
    member_id: 2,
    member_code: 'FPG-002',
    member_name: 'Priya Singh',
    title: 'HIIT & Core Conditioning',
    goal: 'Endurance & Core Conditioning · 45s work / 20s rest',
    is_active: true,
    updated_at: '2026-12-12T16:15:00Z',
    exercises: [
      {
        id: 3005,
        exercise_name: 'Kettlebell Swings',
        day_of_week: 'Monday',
        sets: 4,
        reps: '15',
        rest_seconds: 45,
        notes: 'Explosive hip hinge.',
        sort_order: 1,
      },
      {
        id: 3006,
        exercise_name: 'Hanging Knee Raises',
        day_of_week: 'Wednesday',
        sets: 3,
        reps: '12-15',
        rest_seconds: 45,
        notes: 'Avoid swinging torso.',
        sort_order: 2,
      },
      {
        id: 3007,
        exercise_name: 'Battle Rope Intervals',
        day_of_week: 'Friday',
        sets: 5,
        reps: '30 sec',
        rest_seconds: 30,
        notes: 'Alternating waves at high tempo.',
        sort_order: 3,
      },
    ],
  },
  {
    id: 303,
    member_id: 3,
    member_code: 'FPG-006',
    member_name: 'Karan Mohanty',
    title: 'Strength Foundation 5x5',
    goal: 'Compound Strength & Mobility · 3 days/week',
    is_active: true,
    updated_at: '2026-12-11T10:50:00Z',
    exercises: [
      {
        id: 3008,
        exercise_name: 'Conventional Deadlift',
        day_of_week: 'Monday',
        sets: 5,
        reps: '5',
        rest_seconds: 150,
        notes: '10-min lower-back mobility warm-up prior to working sets.',
        sort_order: 1,
      },
      {
        id: 3009,
        exercise_name: 'Overhead Barbell Press',
        day_of_week: 'Wednesday',
        sets: 5,
        reps: '5',
        rest_seconds: 120,
        notes: 'Squeeze glutes and brace ribs.',
        sort_order: 2,
      },
    ],
  },
  {
    id: 304,
    member_id: 5,
    member_code: 'FPG-011',
    member_name: 'Suresh Nayak',
    title: 'General Mobility & Cardio',
    goal: 'Joint Mobility & Low-Impact Stamina (Paused)',
    is_active: false,
    updated_at: '2026-12-01T14:00:00Z',
    exercises: [
      {
        id: 3010,
        exercise_name: 'Incline Treadmill Walk',
        day_of_week: 'Full Week',
        sets: 1,
        reps: '25 min',
        rest_seconds: 0,
        notes: '5% incline at moderate conversational pace.',
        sort_order: 1,
      },
    ],
  },
];

const EMPTY_PLAN_FORM = {
  member_id: '1',
  title: '',
  goal: '',
  is_active: true,
};

const EMPTY_EXERCISE_FORM = {
  exercise_name: '',
  day_of_week: 'Monday',
  sets: '3',
  reps: '10-12',
  rest_seconds: '60',
  notes: '',
};

export default function TrainerWorkoutPlans() {
  const { activeGym, searchQuery, setSearchQuery } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [workoutPlans, setWorkoutPlans] = useState(INITIAL_DEMO_WORKOUT_PLANS);
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [memberFilter, setMemberFilter] = useState('ALL');

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN_FORM);

  const [exercisesModalPlanId, setExercisesModalPlanId] = useState(null);
  const [exerciseForm, setExerciseForm] = useState(EMPTY_EXERCISE_FORM);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredPlans = useMemo(() => {
    return workoutPlans.filter((plan) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && plan.is_active) ||
        (statusFilter === 'INACTIVE' && !plan.is_active);
      const matchesMember =
        memberFilter === 'ALL' || String(plan.member_id) === String(memberFilter);
      const matchesQuery =
        !combinedQuery ||
        plan.title.toLowerCase().includes(combinedQuery) ||
        plan.member_name.toLowerCase().includes(combinedQuery) ||
        plan.member_code.toLowerCase().includes(combinedQuery) ||
        (plan.goal || '').toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesMember && matchesQuery;
    });
  }, [workoutPlans, statusFilter, memberFilter, combinedQuery]);

  const activePlans = workoutPlans.filter((p) => p.is_active);
  const uniqueMembersCovered = new Set(activePlans.map((p) => p.member_id)).size;
  const totalExercisesCount = workoutPlans.reduce(
    (sum, p) => sum + (p.exercises?.length || 0),
    0
  );

  const activeExercisesPlan = useMemo(
    () => workoutPlans.find((p) => p.id === exercisesModalPlanId) || null,
    [workoutPlans, exercisesModalPlanId]
  );

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearchQuery('');
    setStatusFilter('ALL');
    setMemberFilter('ALL');
  };

  const openCreateModal = () => {
    setEditingPlan(null);
    setPlanForm(EMPTY_PLAN_FORM);
    setPlanModalOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      member_id: String(plan.member_id),
      title: plan.title,
      goal: plan.goal || '',
      is_active: plan.is_active,
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = (e) => {
    e.preventDefault();
    if (!planForm.title.trim()) {
      toast.error('Please enter a workout plan title.');
      return;
    }

    const member =
      DEMO_MEMBER_OPTIONS.find((m) => String(m.id) === String(planForm.member_id)) ||
      DEMO_MEMBER_OPTIONS[0];

    if (editingPlan) {
      setWorkoutPlans((prev) =>
        prev.map((p) =>
          p.id === editingPlan.id
            ? {
                ...p,
                title: planForm.title.trim(),
                goal: planForm.goal.trim(),
                is_active: planForm.is_active,
                updated_at: new Date().toISOString(),
              }
            : p
        )
      );
      toast.success(`Updated workout plan "${planForm.title.trim()}" (demo state).`);
    } else {
      const nextId = Math.max(300, ...workoutPlans.map((p) => p.id)) + 1;
      const created = {
        id: nextId,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.full_name,
        title: planForm.title.trim(),
        goal: planForm.goal.trim(),
        is_active: planForm.is_active,
        updated_at: new Date().toISOString(),
        exercises: [],
      };
      setWorkoutPlans((prev) => [created, ...prev]);
      toast.success(
        `Created workout plan "${created.title}" for ${member.full_name} (demo state).`
      );
    }

    setPlanModalOpen(false);
  };

  const handleTogglePlanStatus = (plan) => {
    const nextActive = !plan.is_active;
    setWorkoutPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id
          ? { ...p, is_active: nextActive, updated_at: new Date().toISOString() }
          : p
      )
    );
    toast.info(
      `"${plan.title}" marked ${nextActive ? 'Active' : 'Inactive'} (demo state).`,
      'Workout Plan Updated'
    );
  };

  const handleAddExercise = (e) => {
    e.preventDefault();
    if (!activeExercisesPlan) return;
    if (!exerciseForm.exercise_name.trim() || !exerciseForm.reps.trim()) {
      toast.error('Exercise name and reps are required.');
      return;
    }

    const existingExercises = activeExercisesPlan.exercises || [];
    const nextExerciseId =
      Math.max(3000, ...workoutPlans.flatMap((p) => (p.exercises || []).map((ex) => ex.id))) + 1;
    const nextSortOrder =
      Math.max(0, ...existingExercises.map((ex) => Number(ex.sort_order) || 0)) + 1;

    const newExercise = {
      id: nextExerciseId,
      exercise_name: exerciseForm.exercise_name.trim(),
      day_of_week: exerciseForm.day_of_week || null,
      sets: Math.max(1, Number(exerciseForm.sets) || 1),
      reps: exerciseForm.reps.trim(),
      rest_seconds:
        exerciseForm.rest_seconds !== '' ? Math.max(0, Number(exerciseForm.rest_seconds)) : null,
      notes: exerciseForm.notes.trim() || null,
      sort_order: nextSortOrder,
    };

    setWorkoutPlans((prev) =>
      prev.map((p) =>
        p.id === activeExercisesPlan.id
          ? { ...p, exercises: [...p.exercises, newExercise], updated_at: new Date().toISOString() }
          : p
      )
    );
    setExerciseForm(EMPTY_EXERCISE_FORM);
    toast.success(
      `Added "${newExercise.exercise_name}" to ${activeExercisesPlan.title} (demo state).`
    );
  };

  const handleDeleteExercise = (exerciseId, exerciseName) => {
    if (!activeExercisesPlan) return;
    setWorkoutPlans((prev) =>
      prev.map((p) =>
        p.id === activeExercisesPlan.id
          ? {
              ...p,
              exercises: p.exercises.filter((ex) => ex.id !== exerciseId),
              updated_at: new Date().toISOString(),
            }
          : p
      )
    );
    toast.info(`Removed "${exerciseName}" from ${activeExercisesPlan.title} (demo state).`);
  };

  const columns = [
    {
      key: 'title',
      header: 'Workout Plan',
      render: (p) => (
        <div className="max-w-xs">
          <p className="font-bold text-[#14263D]">{p.title}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {p.goal || 'No training goal specified'}
          </p>
        </div>
      ),
    },
    {
      key: 'member_name',
      header: 'Assigned Member',
      render: (p) => (
        <div>
          <p className="font-semibold text-[#14263D]">{p.member_name}</p>
          <p className="text-[11px] text-slate-500">{p.member_code}</p>
        </div>
      ),
    },
    {
      key: 'exercises',
      header: 'Exercises',
      render: (p) => (
        <Badge tone="info">
          {p.exercises?.length || 0} {p.exercises?.length === 1 ? 'exercise' : 'exercises'}
        </Badge>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (p) => (
        <Badge tone={p.is_active ? 'success' : 'danger'} dot>
          {p.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            icon={ListChecks}
            onClick={() => {
              setExerciseForm(EMPTY_EXERCISE_FORM);
              setExercisesModalPlanId(p.id);
            }}
          >
            Exercises
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={Edit3}
            onClick={() => openEditModal(p)}
            title="Edit workout plan"
            aria-label={`Edit ${p.title}`}
          />
          <Button
            size="sm"
            variant={p.is_active ? 'dangerOutline' : 'teal'}
            icon={Power}
            onClick={() => handleTogglePlanStatus(p)}
            title={p.is_active ? 'Deactivate plan' : 'Activate plan'}
            aria-label={p.is_active ? `Deactivate ${p.title}` : `Activate ${p.title}`}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">Manage Workout Plans</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Tenant'}
            </Badge>
            <Badge tone="warning">Demo Data</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Design training splits, set goals, and manage daily exercises for assigned members
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/trainer')}>
            Back to Overview
          </Button>
          <Button variant="teal" icon={Plus} onClick={openCreateModal}>
            Create Workout Plan
          </Button>
        </div>
      </div>

      {/* Demonstration Notice */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
        <span>
          <strong className="text-[#14263D]">Demonstration Mode:</strong> Workout plans and
          exercises below update local demonstration state in memory only. No backend API calls are
          made yet.
        </span>
      </div>

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Total Workout Plans"
          value={workoutPlans.length}
          trend="Sample catalog"
          trendTone="neutral"
          icon={Dumbbell}
          accent="blue"
          onClick={() => setStatusFilter('ALL')}
        />
        <KpiCard
          label="Active Workout Plans"
          value={activePlans.length}
          trend={`${workoutPlans.length - activePlans.length} inactive`}
          trendTone="success"
          icon={CheckCircle2}
          accent="success"
          onClick={() => setStatusFilter('ACTIVE')}
        />
        <KpiCard
          label="Members Covered"
          value={uniqueMembersCovered}
          trend={`of ${DEMO_MEMBER_OPTIONS.length} sample members`}
          trendTone="neutral"
          icon={Users}
          accent="teal"
        />
        <KpiCard
          label="Scheduled Exercises"
          value={totalExercisesCount}
          trend="Across all demo plans"
          trendTone="warning"
          icon={ListChecks}
          accent="navy"
        />
      </div>

      {/* Workout Plans Directory */}
      <Card
        title="Member Workout Plans"
        subtitle={`Showing ${filteredPlans.length} of ${workoutPlans.length} demonstration workout plans`}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <Input
                icon={Search}
                placeholder="Search title, member..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Members' },
                  ...DEMO_MEMBER_OPTIONS.map((m) => ({
                    value: String(m.id),
                    label: `${m.full_name} (${m.member_code})`,
                  })),
                ]}
              />
            </div>
            <div className="w-32">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Status' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'INACTIVE', label: 'Inactive' },
                ]}
              />
            </div>
          </div>
        }
      >
        <Table
          columns={columns}
          data={filteredPlans}
          emptyTitle={workoutPlans.length === 0 ? 'No workout plans yet' : 'No matching workout plans'}
          emptyDescription={
            workoutPlans.length === 0
              ? 'Create your first demonstration workout plan for an assigned member.'
              : 'Clear your search query or filters to view all demonstration workout plans.'
          }
          emptyActionLabel={workoutPlans.length === 0 ? 'Create Workout Plan' : 'Reset Filters'}
          onEmptyAction={workoutPlans.length === 0 ? openCreateModal : handleResetFilters}
        />
      </Card>

      {/* Create / Edit Workout Plan Modal */}
      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? `Edit ${editingPlan.title}` : 'Create Workout Plan'}
        subtitle={
          editingPlan
            ? `Assigned to ${editingPlan.member_name} (${editingPlan.member_code}) · Demo State`
            : 'Assign a demonstration workout routine to a member'
        }
        icon={Dumbbell}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <Select
            label="Assigned Member"
            value={planForm.member_id}
            disabled={Boolean(editingPlan)}
            onChange={(e) => setPlanForm((p) => ({ ...p, member_id: e.target.value }))}
            options={DEMO_MEMBER_OPTIONS.map((m) => ({
              value: String(m.id),
              label: `${m.full_name} (${m.member_code})`,
            }))}
            hint={editingPlan ? 'Member assignment is locked after plan creation.' : undefined}
          />

          <Input
            label="Plan Title"
            required
            value={planForm.title}
            onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g. 4-Day Push/Pull Split"
          />

          <Textarea
            label="Training Goal & Notes"
            rows={3}
            value={planForm.goal}
            onChange={(e) => setPlanForm((p) => ({ ...p, goal: e.target.value }))}
            placeholder="Target hypertrophy, strength benchmarks, progression scheme..."
          />

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={planForm.is_active}
              onChange={(e) => setPlanForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="rounded border-[#E2E8F0] text-[#0F766E] focus:ring-[#0F766E]"
            />
            <span className="font-semibold">Plan is Active</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setPlanModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal">
              {editingPlan ? 'Save Changes' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manage Exercises Modal */}
      <Modal
        isOpen={Boolean(activeExercisesPlan)}
        onClose={() => setExercisesModalPlanId(null)}
        title={activeExercisesPlan ? `Exercises · ${activeExercisesPlan.title}` : 'Manage Exercises'}
        subtitle={
          activeExercisesPlan
            ? `${activeExercisesPlan.member_name} (${activeExercisesPlan.member_code}) · Demo State`
            : ''
        }
        icon={ListChecks}
        size="xl"
        footer={
          <Button variant="secondary" onClick={() => setExercisesModalPlanId(null)}>
            Done
          </Button>
        }
      >
        {activeExercisesPlan && (
          <div className="space-y-5">
            {/* Exercise List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#14263D] uppercase tracking-wide">
                  Scheduled Exercises ({activeExercisesPlan.exercises.length})
                </h4>
                {activeExercisesPlan.goal && (
                  <span className="text-[11px] text-slate-500 truncate max-w-md">
                    Goal: {activeExercisesPlan.goal}
                  </span>
                )}
              </div>

              {activeExercisesPlan.exercises.length === 0 ? (
                <div className="border border-dashed border-[#E2E8F0] rounded-card">
                  <EmptyState
                    icon={Dumbbell}
                    title="No exercises added yet"
                    description="Use the form below to add the first exercise to this demonstration workout plan."
                  />
                </div>
              ) : (
                activeExercisesPlan.exercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#14263D]">{ex.exercise_name}</span>
                        {ex.day_of_week && (
                          <Badge tone="info">
                            <Calendar className="w-3 h-3" />
                            <span>{ex.day_of_week}</span>
                          </Badge>
                        )}
                        <Badge tone="teal">
                          {ex.sets} sets × {ex.reps}
                        </Badge>
                        {ex.rest_seconds != null && (
                          <Badge tone="neutral">
                            <Clock className="w-3 h-3" />
                            <span>{ex.rest_seconds}s rest</span>
                          </Badge>
                        )}
                      </div>
                      {ex.notes && <p className="text-xs text-slate-600">{ex.notes}</p>}
                    </div>
                    <Button
                      size="sm"
                      variant="dangerOutline"
                      icon={Trash2}
                      onClick={() => handleDeleteExercise(ex.id, ex.exercise_name)}
                      title="Remove exercise"
                      aria-label={`Remove ${ex.exercise_name}`}
                    />
                  </div>
                ))
              )}
            </div>

            {/* Add Exercise Form */}
            <form
              onSubmit={handleAddExercise}
              className="p-4 rounded-card bg-white border border-[#E2E8F0] space-y-3"
            >
              <h4 className="text-xs font-bold text-[#14263D] uppercase tracking-wide">
                Add Exercise to Plan
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Exercise Name"
                  required
                  containerClassName="sm:col-span-2"
                  value={exerciseForm.exercise_name}
                  onChange={(e) =>
                    setExerciseForm((p) => ({ ...p, exercise_name: e.target.value }))
                  }
                  placeholder="e.g. Lat Pulldown"
                />
                <Select
                  label="Day of Week"
                  value={exerciseForm.day_of_week}
                  onChange={(e) =>
                    setExerciseForm((p) => ({ ...p, day_of_week: e.target.value }))
                  }
                  options={DAY_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Sets"
                  type="number"
                  required
                  min="1"
                  max="50"
                  value={exerciseForm.sets}
                  onChange={(e) => setExerciseForm((p) => ({ ...p, sets: e.target.value }))}
                  placeholder="3"
                />
                <Input
                  label="Reps / Duration"
                  required
                  value={exerciseForm.reps}
                  onChange={(e) => setExerciseForm((p) => ({ ...p, reps: e.target.value }))}
                  placeholder="10-12"
                />
                <Input
                  label="Rest (Seconds)"
                  type="number"
                  min="0"
                  max="3600"
                  value={exerciseForm.rest_seconds}
                  onChange={(e) =>
                    setExerciseForm((p) => ({ ...p, rest_seconds: e.target.value }))
                  }
                  placeholder="60"
                />
              </div>

              <Textarea
                label="Coaching Cues / Notes"
                rows={2}
                value={exerciseForm.notes}
                onChange={(e) => setExerciseForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Tempo, grip width, or RPE instructions..."
              />

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="sm" icon={Plus}>
                  Add Exercise
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
