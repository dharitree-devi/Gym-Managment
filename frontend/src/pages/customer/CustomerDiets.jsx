import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Apple,
  Utensils,
  Flame,
  Clock,
  ArrowLeft,
  Info,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dietsApi } from '../../api/endpoints';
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

function roundOneDecimal(value) {
  return Math.round(Number(value) * 10) / 10;
}

export default function CustomerDiets() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    members = [],
    dietPlans = [],
  } = useAuth();
  const navigate = useNavigate();

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveDiets, setLiveDiets] = useState([]);

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [mealFilter, setMealFilter] = useState('ALL');

  const loadLiveDiets = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      const res = await dietsApi.list();
      setLiveDiets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setLiveError(err.message || 'Unable to load your assigned diet plans.');
    } finally {
      setLiveLoading(false);
    }
  }, [apiMode, currentUser]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadLiveDiets();
    }
  }, [apiMode, currentUser, loadLiveDiets]);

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

  // Strictly scope diet plans to the logged-in customer
  const customerPlans = useMemo(() => {
    if (apiMode === 'live') return liveDiets;
    if (!demoMemberProfile) return [];
    return dietPlans.filter((d) => d.member_id === demoMemberProfile.id);
  }, [apiMode, liveDiets, dietPlans, demoMemberProfile]);

  const activePlans = useMemo(
    () => customerPlans.filter((p) => p.is_active !== false),
    [customerPlans]
  );

  const selectedPlan = useMemo(() => {
    if (!customerPlans.length) return null;
    if (selectedPlanId) {
      const found = customerPlans.find((p) => String(p.id) === String(selectedPlanId));
      if (found) return found;
    }
    return activePlans[0] || customerPlans[0];
  }, [customerPlans, activePlans, selectedPlanId]);

  const sortedMeals = useMemo(() => {
    const list = selectedPlan?.meals || [];
    return [...list].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  }, [selectedPlan]);

  const availableMealNames = useMemo(
    () => Array.from(new Set(sortedMeals.map((m) => m.meal_name).filter(Boolean))),
    [sortedMeals]
  );

  const filteredMeals = useMemo(() => {
    if (mealFilter === 'ALL') return sortedMeals;
    return sortedMeals.filter((m) => m.meal_name === mealFilter);
  }, [sortedMeals, mealFilter]);

  const macroSummary = useMemo(() => {
    const totals = sortedMeals.reduce(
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
      protein: roundOneDecimal(totals.protein),
      carbs: roundOneDecimal(totals.carbs),
      fat: roundOneDecimal(totals.fat),
    };
  }, [sortedMeals]);

  const totalScheduledMealsCount = useMemo(
    () => customerPlans.reduce((sum, p) => sum + (p.meals?.length || 0), 0),
    [customerPlans]
  );

  const primaryCalorieTarget = selectedPlan?.daily_calories || activePlans[0]?.daily_calories || null;

  if (isInitializing || (apiMode === 'live' && liveLoading)) {
    return <LoadingState message="Loading your assigned diet plans..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Please sign in again to view your diet plans."
      />
    );
  }

  if (apiMode === 'live' && liveError) {
    return (
      <ErrorState
        title="Could Not Load Diet Plans"
        message={liveError}
        onRetry={loadLiveDiets}
      />
    );
  }

  const mealColumns = [
    {
      key: 'meal_name',
      header: 'Meal',
      render: (m) => (
        <div>
          <p className="font-bold text-[#14263D]">{m.meal_name}</p>
          {m.meal_time && (
            <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" />
              <span>{m.meal_time}</span>
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'foods',
      header: 'Food Items & Quantities',
      render: (m) => <p className="text-xs text-slate-700 max-w-md">{m.foods}</p>,
    },
    {
      key: 'calories',
      header: 'Calories',
      render: (m) =>
        m.calories != null ? (
          <Badge tone="teal">{Number(m.calories).toLocaleString('en-IN')} kcal</Badge>
        ) : (
          <span className="text-[11px] text-slate-400 italic">—</span>
        ),
    },
    {
      key: 'macros',
      header: 'Macros (P / C / F)',
      render: (m) => {
        const hasMacros =
          m.protein_grams != null || m.carbs_grams != null || m.fat_grams != null;
        return hasMacros ? (
          <span className="text-xs text-slate-600 font-medium whitespace-nowrap">
            {m.protein_grams ?? 0}g / {m.carbs_grams ?? 0}g / {m.fat_grams ?? 0}g
          </span>
        ) : (
          <span className="text-[11px] text-slate-400 italic">—</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">My Diet Plan</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Member'}
            </Badge>
            {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Review your daily meal schedule, food portions, calorie targets, and macro breakdown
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
            <strong className="text-[#14263D]">Demonstration Mode:</strong> No diet plans exist in
            local demo storage yet. Assigned nutrition plans from FastAPI (`GET /api/v1/diets/`)
            will appear here when connected to the live backend.
          </span>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Assigned Diet Plans"
          value={customerPlans.length}
          trend={customerPlans.length > 0 ? 'Personal nutrition' : 'None assigned yet'}
          trendTone={customerPlans.length > 0 ? 'success' : 'neutral'}
          icon={Apple}
          accent="blue"
        />
        <KpiCard
          label="Active Diet Plans"
          value={activePlans.length}
          trend={activePlans.length > 0 ? 'Current plan' : 'No active plan'}
          trendTone={activePlans.length > 0 ? 'success' : 'neutral'}
          icon={CheckCircle2}
          accent="success"
        />
        <KpiCard
          label="Daily Calorie Target"
          value={
            primaryCalorieTarget != null
              ? `${Number(primaryCalorieTarget).toLocaleString('en-IN')} kcal`
              : '—'
          }
          trend={selectedPlan ? selectedPlan.title : 'Awaiting plan'}
          trendTone="neutral"
          icon={Flame}
          accent="warning"
        />
        <KpiCard
          label="Scheduled Meals"
          value={totalScheduledMealsCount}
          trend="Across assigned plans"
          trendTone="neutral"
          icon={Utensils}
          accent="teal"
        />
      </div>

      {/* Empty State when Customer has no assigned diet plans */}
      {customerPlans.length === 0 ? (
        <Card title="Assigned Diet Plans" subtitle="Personal nutrition plans from your trainer or gym">
          <EmptyState
            icon={Apple}
            title="No diet plans assigned yet"
            description="Once your trainer or gym administrator assigns a nutrition plan to your member profile, your daily meals and macros will appear here."
            actionLabel="Back to Overview"
            onAction={() => navigate('/customer')}
          />
        </Card>
      ) : (
        <>
          {/* Plan Details & Macro Summary */}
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
                        setMealFilter('ALL');
                      }}
                      options={customerPlans.map((p) => ({
                        value: String(p.id),
                        label: p.title,
                      }))}
                    />
                  </div>
                )}
                {selectedPlan.daily_calories && (
                  <Badge tone="teal">
                    {Number(selectedPlan.daily_calories).toLocaleString('en-IN')} kcal/day
                  </Badge>
                )}
                <Badge tone={selectedPlan.is_active ? 'success' : 'danger'} dot>
                  {selectedPlan.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>Plan Description &amp; Guidance</span>
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {selectedPlan.notes || 'No specific nutrition notes provided by your trainer.'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Planned Calories</p>
                  <p className="text-sm font-extrabold text-[#14263D] mt-0.5">
                    {macroSummary.calories.toLocaleString('en-IN')} kcal
                  </p>
                </div>
                <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Protein</p>
                  <p className="text-sm font-extrabold text-[#0F766E] mt-0.5">
                    {macroSummary.protein} g
                  </p>
                </div>
                <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Carbs</p>
                  <p className="text-sm font-extrabold text-[#2563EB] mt-0.5">
                    {macroSummary.carbs} g
                  </p>
                </div>
                <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Fats</p>
                  <p className="text-sm font-extrabold text-[#D97706] mt-0.5">
                    {macroSummary.fat} g
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Daily Meal Schedule Table */}
          <Card
            title="Daily Meal Schedule"
            subtitle={`Showing ${filteredMeals.length} of ${sortedMeals.length} meals`}
            noPadding
            action={
              availableMealNames.length > 1 && (
                <div className="w-44">
                  <Select
                    value={mealFilter}
                    onChange={(e) => setMealFilter(e.target.value)}
                    options={[
                      { value: 'ALL', label: 'All Meals' },
                      ...availableMealNames.map((name) => ({ value: name, label: name })),
                    ]}
                  />
                </div>
              )
            }
          >
            <Table
              columns={mealColumns}
              data={filteredMeals}
              emptyTitle={
                sortedMeals.length === 0
                  ? 'No meals added to this plan yet'
                  : 'No matching meals'
              }
              emptyDescription={
                sortedMeals.length === 0
                  ? 'Your trainer has created the diet plan and will add meal details soon.'
                  : 'Select All Meals to view your full daily nutrition schedule.'
              }
              emptyActionLabel={sortedMeals.length > 0 ? 'Show All Meals' : undefined}
              onEmptyAction={sortedMeals.length > 0 ? () => setMealFilter('ALL') : undefined}
            />
          </Card>
        </>
      )}
    </div>
  );
}
