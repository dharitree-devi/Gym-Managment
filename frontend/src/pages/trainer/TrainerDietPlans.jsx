import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Apple,
  Plus,
  Search,
  Edit3,
  Power,
  Trash2,
  Utensils,
  Users,
  Flame,
  ArrowLeft,
  Info,
  Clock,
  CheckCircle2,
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
 * Demonstration assigned-member options and diet plans for Trainer UI development.
 * Field names match the backend DietPlanOut / DietMealOut contract for easy future wiring.
 * No live backend API calls are made on this page yet.
 */
const DEMO_MEMBER_OPTIONS = [
  { id: 1, member_code: 'FPG-001', full_name: 'Rahul Sharma' },
  { id: 2, member_code: 'FPG-002', full_name: 'Priya Singh' },
  { id: 3, member_code: 'FPG-006', full_name: 'Karan Mohanty' },
  { id: 4, member_code: 'FPG-008', full_name: 'Ananya Das' },
  { id: 5, member_code: 'FPG-011', full_name: 'Suresh Nayak' },
];

const INITIAL_DEMO_DIET_PLANS = [
  {
    id: 201,
    member_id: 1,
    member_code: 'FPG-001',
    member_name: 'Rahul Sharma',
    title: 'Lean Muscle 2,600 kcal',
    daily_calories: 2600,
    notes: 'High-protein hypertrophy split nutrition; hydrate 3.5L daily.',
    is_active: true,
    updated_at: '2026-12-13T09:15:00Z',
    meals: [
      {
        id: 2001,
        meal_name: 'Breakfast',
        meal_time: '07:30 AM',
        calories: 580,
        protein_grams: 40,
        carbs_grams: 64,
        fat_grams: 16,
        foods: '60g rolled oats, 1 scoop whey, 4 egg whites, 1 banana, 10 almonds',
        sort_order: 1,
      },
      {
        id: 2002,
        meal_name: 'Lunch',
        meal_time: '01:00 PM',
        calories: 760,
        protein_grams: 54,
        carbs_grams: 82,
        fat_grams: 20,
        foods: '180g grilled chicken breast, 200g cooked rice, mixed greens, 1 tsp olive oil',
        sort_order: 2,
      },
      {
        id: 2003,
        meal_name: 'Post-Workout Shake & Snack',
        meal_time: '06:15 PM',
        calories: 440,
        protein_grams: 36,
        carbs_grams: 52,
        fat_grams: 8,
        foods: '1.5 scoops whey isolate, 2 slices multigrain toast, 1 tbsp peanut butter',
        sort_order: 3,
      },
      {
        id: 2004,
        meal_name: 'Dinner',
        meal_time: '08:45 PM',
        calories: 820,
        protein_grams: 52,
        carbs_grams: 74,
        fat_grams: 28,
        foods: '200g grilled paneer/fish, 2 whole wheat rotis, sautéed broccoli & bell peppers',
        sort_order: 4,
      },
    ],
  },
  {
    id: 202,
    member_id: 2,
    member_code: 'FPG-002',
    member_name: 'Priya Singh',
    title: 'Balanced Fat Loss 1,850 kcal',
    daily_calories: 1850,
    notes: 'Moderate calorie deficit paired with HIIT & core conditioning.',
    is_active: true,
    updated_at: '2026-12-12T17:40:00Z',
    meals: [
      {
        id: 2005,
        meal_name: 'Breakfast',
        meal_time: '08:00 AM',
        calories: 420,
        protein_grams: 28,
        carbs_grams: 46,
        fat_grams: 12,
        foods: '2 moong dal chillas, 100g low-fat Greek yogurt, berries',
        sort_order: 1,
      },
      {
        id: 2006,
        meal_name: 'Lunch',
        meal_time: '01:30 PM',
        calories: 610,
        protein_grams: 42,
        carbs_grams: 58,
        fat_grams: 18,
        foods: '150g tofu/chicken stir-fry, 150g quinoa, cucumber-tomato salad',
        sort_order: 2,
      },
      {
        id: 2007,
        meal_name: 'Dinner',
        meal_time: '08:00 PM',
        calories: 520,
        protein_grams: 38,
        carbs_grams: 40,
        fat_grams: 18,
        foods: 'Grilled fish or paneer tikka (150g), roasted zucchini & soup',
        sort_order: 3,
      },
    ],
  },
  {
    id: 203,
    member_id: 3,
    member_code: 'FPG-006',
    member_name: 'Karan Mohanty',
    title: 'Strength Surplus 2,800 kcal',
    daily_calories: 2800,
    notes: 'Supports 5x5 heavy compound lifts; extra carbs on deadlift/squat days.',
    is_active: true,
    updated_at: '2026-12-11T11:20:00Z',
    meals: [
      {
        id: 2008,
        meal_name: 'Breakfast',
        meal_time: '07:00 AM',
        calories: 690,
        protein_grams: 42,
        carbs_grams: 78,
        fat_grams: 22,
        foods: '3 whole eggs + 3 whites omelette, 3 brown bread toasts, 1 apple',
        sort_order: 1,
      },
      {
        id: 2009,
        meal_name: 'Lunch',
        meal_time: '01:15 PM',
        calories: 910,
        protein_grams: 58,
        carbs_grams: 105,
        fat_grams: 24,
        foods: '200g chicken curry (light oil), 250g steamed rice, dal & salad',
        sort_order: 2,
      },
    ],
  },
  {
    id: 204,
    member_id: 4,
    member_code: 'FPG-008',
    member_name: 'Ananya Das',
    title: 'High-Protein Vegetarian 1,750 kcal',
    daily_calories: 1750,
    notes: 'Plant-forward protein distribution; paused during schedule review.',
    is_active: false,
    updated_at: '2026-12-08T15:05:00Z',
    meals: [
      {
        id: 2010,
        meal_name: 'Breakfast',
        meal_time: '08:30 AM',
        calories: 410,
        protein_grams: 26,
        carbs_grams: 44,
        fat_grams: 13,
        foods: 'Besan chilla with 80g grated paneer, mint chutney',
        sort_order: 1,
      },
    ],
  },
];

const EMPTY_PLAN_FORM = {
  member_id: '1',
  title: '',
  daily_calories: '2200',
  notes: '',
  is_active: true,
};

const EMPTY_MEAL_FORM = {
  meal_name: '',
  meal_time: '',
  calories: '',
  protein_grams: '',
  carbs_grams: '',
  fat_grams: '',
  foods: '',
};

export default function TrainerDietPlans() {
  const { activeGym, searchQuery, setSearchQuery } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [dietPlans, setDietPlans] = useState(INITIAL_DEMO_DIET_PLANS);
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [memberFilter, setMemberFilter] = useState('ALL');

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN_FORM);

  const [mealsModalPlanId, setMealsModalPlanId] = useState(null);
  const [mealForm, setMealForm] = useState(EMPTY_MEAL_FORM);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredPlans = useMemo(() => {
    return dietPlans.filter((plan) => {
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
        (plan.notes || '').toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesMember && matchesQuery;
    });
  }, [dietPlans, statusFilter, memberFilter, combinedQuery]);

  const activePlans = dietPlans.filter((p) => p.is_active);
  const uniqueMembersCovered = new Set(activePlans.map((p) => p.member_id)).size;
  const avgCalories = useMemo(() => {
    const withCalories = activePlans.filter((p) => Number(p.daily_calories) > 0);
    if (!withCalories.length) return 0;
    const total = withCalories.reduce((sum, p) => sum + Number(p.daily_calories || 0), 0);
    return Math.round(total / withCalories.length);
  }, [activePlans]);

  const activeMealsPlan = useMemo(
    () => dietPlans.find((p) => p.id === mealsModalPlanId) || null,
    [dietPlans, mealsModalPlanId]
  );

  const mealsSummary = useMemo(() => {
    const list = activeMealsPlan?.meals || [];
    const totals = list.reduce(
      (acc, m) => ({
        calories: acc.calories + Number(m.calories || 0),
        protein: acc.protein + Number(m.protein_grams || 0),
        carbs: acc.carbs + Number(m.carbs_grams || 0),
        fat: acc.fat + Number(m.fat_grams || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    return {
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein * 10) / 10,
      carbs: Math.round(totals.carbs * 10) / 10,
      fat: Math.round(totals.fat * 10) / 10,
    };
  }, [activeMealsPlan]);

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
      daily_calories: plan.daily_calories ? String(plan.daily_calories) : '',
      notes: plan.notes || '',
      is_active: plan.is_active,
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = (e) => {
    e.preventDefault();
    if (!planForm.title.trim()) {
      toast.error('Please enter a diet plan title.');
      return;
    }

    const member =
      DEMO_MEMBER_OPTIONS.find((m) => String(m.id) === String(planForm.member_id)) ||
      DEMO_MEMBER_OPTIONS[0];
    const parsedCalories = planForm.daily_calories ? Number(planForm.daily_calories) : null;

    if (editingPlan) {
      setDietPlans((prev) =>
        prev.map((p) =>
          p.id === editingPlan.id
            ? {
                ...p,
                title: planForm.title.trim(),
                daily_calories: parsedCalories,
                notes: planForm.notes.trim(),
                is_active: planForm.is_active,
                updated_at: new Date().toISOString(),
              }
            : p
        )
      );
      toast.success(`Updated diet plan "${planForm.title.trim()}" (demo state).`);
    } else {
      const nextId = Math.max(200, ...dietPlans.map((p) => p.id)) + 1;
      const created = {
        id: nextId,
        member_id: member.id,
        member_code: member.member_code,
        member_name: member.full_name,
        title: planForm.title.trim(),
        daily_calories: parsedCalories,
        notes: planForm.notes.trim(),
        is_active: planForm.is_active,
        updated_at: new Date().toISOString(),
        meals: [],
      };
      setDietPlans((prev) => [created, ...prev]);
      toast.success(`Created diet plan "${created.title}" for ${member.full_name} (demo state).`);
    }

    setPlanModalOpen(false);
  };

  const handleTogglePlanStatus = (plan) => {
    const nextActive = !plan.is_active;
    setDietPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id
          ? { ...p, is_active: nextActive, updated_at: new Date().toISOString() }
          : p
      )
    );
    toast.info(
      `"${plan.title}" marked ${nextActive ? 'Active' : 'Inactive'} (demo state).`,
      'Diet Plan Updated'
    );
  };

  const handleAddMeal = (e) => {
    e.preventDefault();
    if (!activeMealsPlan) return;
    if (!mealForm.meal_name.trim() || !mealForm.foods.trim()) {
      toast.error('Meal name and food items are required.');
      return;
    }

    const existingMeals = activeMealsPlan.meals || [];
    const nextMealId =
      Math.max(2000, ...dietPlans.flatMap((p) => (p.meals || []).map((m) => m.id))) + 1;
    const nextSortOrder =
      Math.max(0, ...existingMeals.map((m) => Number(m.sort_order) || 0)) + 1;

    const newMeal = {
      id: nextMealId,
      meal_name: mealForm.meal_name.trim(),
      meal_time: mealForm.meal_time.trim() || null,
      calories: mealForm.calories ? Number(mealForm.calories) : null,
      protein_grams: mealForm.protein_grams ? Number(mealForm.protein_grams) : null,
      carbs_grams: mealForm.carbs_grams ? Number(mealForm.carbs_grams) : null,
      fat_grams: mealForm.fat_grams ? Number(mealForm.fat_grams) : null,
      foods: mealForm.foods.trim(),
      sort_order: nextSortOrder,
    };

    setDietPlans((prev) =>
      prev.map((p) =>
        p.id === activeMealsPlan.id
          ? { ...p, meals: [...p.meals, newMeal], updated_at: new Date().toISOString() }
          : p
      )
    );
    setMealForm(EMPTY_MEAL_FORM);
    toast.success(`Added "${newMeal.meal_name}" to ${activeMealsPlan.title} (demo state).`);
  };

  const handleDeleteMeal = (mealId, mealName) => {
    if (!activeMealsPlan) return;
    setDietPlans((prev) =>
      prev.map((p) =>
        p.id === activeMealsPlan.id
          ? {
              ...p,
              meals: p.meals.filter((m) => m.id !== mealId),
              updated_at: new Date().toISOString(),
            }
          : p
      )
    );
    toast.info(`Removed "${mealName}" from ${activeMealsPlan.title} (demo state).`);
  };

  const columns = [
    {
      key: 'title',
      header: 'Diet Plan',
      render: (p) => (
        <div className="max-w-xs">
          <p className="font-bold text-[#14263D]">{p.title}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {p.notes || 'No coaching notes added'}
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
      key: 'daily_calories',
      header: 'Daily Target',
      render: (p) =>
        p.daily_calories ? (
          <Badge tone="teal">{Number(p.daily_calories).toLocaleString('en-IN')} kcal</Badge>
        ) : (
          <span className="text-[11px] text-slate-400 italic">Not set</span>
        ),
    },
    {
      key: 'meals',
      header: 'Meals',
      render: (p) => (
        <Badge tone="info">
          {p.meals?.length || 0} {p.meals?.length === 1 ? 'meal' : 'meals'}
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
            icon={Utensils}
            onClick={() => {
              setMealForm(EMPTY_MEAL_FORM);
              setMealsModalPlanId(p.id);
            }}
          >
            Meals
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={Edit3}
            onClick={() => openEditModal(p)}
            title="Edit diet plan"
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
            <h1 className="text-2xl font-bold text-[#14263D]">Manage Diet Plans</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Tenant'}
            </Badge>
            <Badge tone="warning">Demo Data</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Create nutrition plans, set daily calorie targets, and organize meals for assigned members
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/trainer')}>
            Back to Overview
          </Button>
          <Button variant="teal" icon={Plus} onClick={openCreateModal}>
            Create Diet Plan
          </Button>
        </div>
      </div>

      {/* Demonstration Notice */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
        <span>
          <strong className="text-[#14263D]">Demonstration Mode:</strong> Diet plans and meal edits
          below update local demonstration state in memory only. No backend API calls are made yet.
        </span>
      </div>

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Total Diet Plans"
          value={dietPlans.length}
          trend="Sample catalog"
          trendTone="neutral"
          icon={Apple}
          accent="blue"
          onClick={() => setStatusFilter('ALL')}
        />
        <KpiCard
          label="Active Diet Plans"
          value={activePlans.length}
          trend={`${dietPlans.length - activePlans.length} inactive`}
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
          label="Avg. Calorie Target"
          value={`${avgCalories.toLocaleString('en-IN')} kcal`}
          trend="Active demo plans"
          trendTone="warning"
          icon={Flame}
          accent="warning"
        />
      </div>

      {/* Diet Plans Directory */}
      <Card
        title="Member Diet Plans"
        subtitle={`Showing ${filteredPlans.length} of ${dietPlans.length} demonstration diet plans`}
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
          emptyTitle={dietPlans.length === 0 ? 'No diet plans yet' : 'No matching diet plans'}
          emptyDescription={
            dietPlans.length === 0
              ? 'Create your first demonstration diet plan for an assigned member.'
              : 'Clear your search query or filters to view all demonstration diet plans.'
          }
          emptyActionLabel={dietPlans.length === 0 ? 'Create Diet Plan' : 'Reset Filters'}
          onEmptyAction={dietPlans.length === 0 ? openCreateModal : handleResetFilters}
        />
      </Card>

      {/* Create / Edit Diet Plan Modal */}
      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? `Edit ${editingPlan.title}` : 'Create Diet Plan'}
        subtitle={
          editingPlan
            ? `Assigned to ${editingPlan.member_name} (${editingPlan.member_code}) · Demo State`
            : 'Assign a demonstration nutrition plan to a member'
        }
        icon={Apple}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Plan Title"
              required
              containerClassName="sm:col-span-2"
              value={planForm.title}
              onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Lean Recomp 2,100 kcal"
            />
            <Input
              label="Daily Calories"
              type="number"
              min="500"
              max="15000"
              value={planForm.daily_calories}
              onChange={(e) => setPlanForm((p) => ({ ...p, daily_calories: e.target.value }))}
              placeholder="2100"
            />
          </div>

          <Textarea
            label="Nutrition Notes"
            rows={3}
            value={planForm.notes}
            onChange={(e) => setPlanForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Hydration targets, meal timing, allergies, or supplement notes..."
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

      {/* Manage Meals Modal */}
      <Modal
        isOpen={Boolean(activeMealsPlan)}
        onClose={() => setMealsModalPlanId(null)}
        title={activeMealsPlan ? `Meals · ${activeMealsPlan.title}` : 'Manage Meals'}
        subtitle={
          activeMealsPlan
            ? `${activeMealsPlan.member_name} (${activeMealsPlan.member_code}) · Target: ${
                activeMealsPlan.daily_calories
                  ? `${activeMealsPlan.daily_calories} kcal`
                  : 'Flexible'
              } · Demo State`
            : ''
        }
        icon={Utensils}
        size="xl"
        footer={
          <Button variant="secondary" onClick={() => setMealsModalPlanId(null)}>
            Done
          </Button>
        }
      >
        {activeMealsPlan && (
          <div className="space-y-5">
            {/* Macro Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Planned Calories</p>
                <p className="text-sm font-extrabold text-[#14263D] mt-0.5">
                  {mealsSummary.calories.toLocaleString('en-IN')} kcal
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Protein</p>
                <p className="text-sm font-extrabold text-[#0F766E] mt-0.5">
                  {mealsSummary.protein} g
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Carbs</p>
                <p className="text-sm font-extrabold text-[#2563EB] mt-0.5">
                  {mealsSummary.carbs} g
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Fats</p>
                <p className="text-sm font-extrabold text-[#D97706] mt-0.5">
                  {mealsSummary.fat} g
                </p>
              </div>
            </div>

            {/* Existing Meals List */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-[#14263D] uppercase tracking-wide">
                Scheduled Meals ({activeMealsPlan.meals.length})
              </h4>

              {activeMealsPlan.meals.length === 0 ? (
                <div className="border border-dashed border-[#E2E8F0] rounded-card">
                  <EmptyState
                    icon={Utensils}
                    title="No meals added yet"
                    description="Use the form below to add the first meal to this demonstration diet plan."
                  />
                </div>
              ) : (
                activeMealsPlan.meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#14263D]">{meal.meal_name}</span>
                        {meal.meal_time && (
                          <Badge tone="neutral">
                            <Clock className="w-3 h-3" />
                            <span>{meal.meal_time}</span>
                          </Badge>
                        )}
                        {meal.calories != null && (
                          <Badge tone="teal">{meal.calories} kcal</Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">{meal.foods}</p>
                      <p className="text-[11px] text-slate-500">
                        P: {meal.protein_grams ?? 0}g · C: {meal.carbs_grams ?? 0}g · F:{' '}
                        {meal.fat_grams ?? 0}g
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="dangerOutline"
                      icon={Trash2}
                      onClick={() => handleDeleteMeal(meal.id, meal.meal_name)}
                      title="Remove meal"
                      aria-label={`Remove ${meal.meal_name}`}
                    />
                  </div>
                ))
              )}
            </div>

            {/* Add Meal Form */}
            <form
              onSubmit={handleAddMeal}
              className="p-4 rounded-card bg-white border border-[#E2E8F0] space-y-3"
            >
              <h4 className="text-xs font-bold text-[#14263D] uppercase tracking-wide">
                Add Meal to Plan
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Meal Name"
                  required
                  value={mealForm.meal_name}
                  onChange={(e) => setMealForm((p) => ({ ...p, meal_name: e.target.value }))}
                  placeholder="e.g. Pre-Workout Snack"
                />
                <Input
                  label="Meal Time"
                  value={mealForm.meal_time}
                  onChange={(e) => setMealForm((p) => ({ ...p, meal_time: e.target.value }))}
                  placeholder="e.g. 05:00 PM"
                />
                <Input
                  label="Calories (kcal)"
                  type="number"
                  min="0"
                  max="10000"
                  value={mealForm.calories}
                  onChange={(e) => setMealForm((p) => ({ ...p, calories: e.target.value }))}
                  placeholder="350"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Protein (g)"
                  type="number"
                  min="0"
                  step="0.1"
                  value={mealForm.protein_grams}
                  onChange={(e) => setMealForm((p) => ({ ...p, protein_grams: e.target.value }))}
                  placeholder="28"
                />
                <Input
                  label="Carbs (g)"
                  type="number"
                  min="0"
                  step="0.1"
                  value={mealForm.carbs_grams}
                  onChange={(e) => setMealForm((p) => ({ ...p, carbs_grams: e.target.value }))}
                  placeholder="40"
                />
                <Input
                  label="Fat (g)"
                  type="number"
                  min="0"
                  step="0.1"
                  value={mealForm.fat_grams}
                  onChange={(e) => setMealForm((p) => ({ ...p, fat_grams: e.target.value }))}
                  placeholder="8"
                />
              </div>

              <Textarea
                label="Foods & Portions"
                required
                rows={2}
                value={mealForm.foods}
                onChange={(e) => setMealForm((p) => ({ ...p, foods: e.target.value }))}
                placeholder="e.g. 1 banana, 1 scoop whey protein, 5 soaked almonds"
              />

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="sm" icon={Plus}>
                  Add Meal
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
