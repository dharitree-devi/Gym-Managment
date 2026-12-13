import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Dumbbell,
  Apple,
  QrCode,
  TrendingUp,
  Search,
  Clock,
  CheckCircle2,
  ClipboardList,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, Input, KpiCard, Table } from '../../components/ui';

/**
 * Demonstration dataset for the Trainer Dashboard overview.
 * No live backend API calls are made here yet.
 */
const DEMO_TRAINER_KPI_SUMMARY = {
  assignedMembers: 12,
  activeWorkoutPlans: 9,
  activeDietPlans: 7,
  todaysCheckIns: 6,
};

const DEMO_RECENT_MEMBER_ACTIVITY = [
  {
    id: 1,
    member_code: 'FPG-001',
    member_name: 'Rahul Sharma',
    workout_plan: 'Hypertrophy Upper/Lower Split',
    last_activity: 'Logged Day 3 Push Session · 35 mins ago',
    status: 'On Track',
    statusTone: 'success',
  },
  {
    id: 2,
    member_code: 'FPG-002',
    member_name: 'Priya Singh',
    workout_plan: 'HIIT & Core Conditioning',
    last_activity: 'Updated Body Weight (61.4 kg) · 2 hrs ago',
    status: 'Active',
    statusTone: 'teal',
  },
  {
    id: 3,
    member_code: 'FPG-006',
    member_name: 'Karan Mohanty',
    workout_plan: 'Strength Foundation 5x5',
    last_activity: 'Completed Squat Progression · Yesterday',
    status: 'Needs Review',
    statusTone: 'warning',
  },
  {
    id: 4,
    member_code: 'FPG-008',
    member_name: 'Ananya Das',
    workout_plan: 'Lean Fat Loss Circuit',
    last_activity: 'Missed scheduled weigh-in · 3 days ago',
    status: 'Check-In Due',
    statusTone: 'danger',
  },
];

const DEMO_RECENT_ATTENDANCE = [
  {
    id: 501,
    member_name: 'Rahul Sharma',
    member_code: 'FPG-001',
    session_label: 'Morning Strength Batch',
    check_in_time: '06:45 AM',
    check_out_time: '08:05 AM',
    status: 'CHECKED_OUT',
  },
  {
    id: 502,
    member_name: 'Priya Singh',
    member_code: 'FPG-002',
    session_label: 'HIIT Conditioning',
    check_in_time: '07:20 AM',
    check_out_time: null,
    status: 'CHECKED_IN',
  },
  {
    id: 503,
    member_name: 'Karan Mohanty',
    member_code: 'FPG-006',
    session_label: 'Power & Mobility',
    check_in_time: '08:10 AM',
    check_out_time: null,
    status: 'CHECKED_IN',
  },
  {
    id: 504,
    member_name: 'Ananya Das',
    member_code: 'FPG-008',
    session_label: 'Evening Circuit',
    check_in_time: 'Yesterday · 06:30 PM',
    check_out_time: '07:40 PM',
    status: 'CHECKED_OUT',
  },
];

export default function TrainerDashboard() {
  const { currentUser, activeGym, searchQuery } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [localSearch, setLocalSearch] = useState('');

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredActivity = useMemo(() => {
    return DEMO_RECENT_MEMBER_ACTIVITY.filter((item) => {
      if (!combinedQuery) return true;
      return (
        item.member_name.toLowerCase().includes(combinedQuery) ||
        item.member_code.toLowerCase().includes(combinedQuery) ||
        item.workout_plan.toLowerCase().includes(combinedQuery) ||
        item.status.toLowerCase().includes(combinedQuery)
      );
    });
  }, [combinedQuery]);

  const handlePendingAction = (moduleName) => {
    toast.info(
      `${moduleName} view will be connected in the next Trainer Dashboard step.`,
      'Coming Next'
    );
  };

  const activityColumns = [
    {
      key: 'member_name',
      header: 'Member Name',
      render: (row) => (
        <div>
          <p className="font-bold text-[#14263D]">{row.member_name}</p>
          <p className="text-[11px] text-slate-500">{row.member_code}</p>
        </div>
      ),
    },
    {
      key: 'workout_plan',
      header: 'Workout Plan',
      render: (row) => <Badge tone="info">{row.workout_plan}</Badge>,
    },
    {
      key: 'last_activity',
      header: 'Last Activity',
      render: (row) => <span className="text-xs text-slate-600">{row.last_activity}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.statusTone} dot>
          {row.status}
        </Badge>
      ),
    },
  ];

  const trainerName = currentUser?.full_name || currentUser?.email || 'Coach';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header — matches GymAdminDashboard pattern with gym context */}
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
              {(activeGym?.name || 'JT').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-[#14263D]">Trainer Dashboard</h1>
              <Badge tone="teal" dot>
                {activeGym?.name || 'Gym Tenant'}
              </Badge>
              <Badge tone="warning">Demo Data</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Welcome back, <span className="font-semibold text-[#14263D]">{trainerName}</span>
              {activeGym?.address ? ` · ${activeGym.address}` : ' · Manage assigned members, plans, and check-ins'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            icon={Users}
            onClick={() => navigate('/trainer/members')}
          >
            View Members
          </Button>
          <Button
            variant="teal"
            icon={Dumbbell}
            onClick={() => handlePendingAction('Manage Workouts')}
          >
            Manage Workouts
          </Button>
        </div>
      </div>

      {/* Demonstration Data Notice */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
        <span>
          <strong className="text-[#14263D]">Demonstration Preview:</strong> Metrics, activity rows,
          and attendance entries below use local sample data until Trainer APIs are connected.
        </span>
      </div>

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Assigned Members"
          value={DEMO_TRAINER_KPI_SUMMARY.assignedMembers}
          trend="Sample active roster"
          trendTone="success"
          icon={Users}
          accent="blue"
          onClick={() => navigate('/trainer/members')}
        />
        <KpiCard
          label="Active Workout Plans"
          value={DEMO_TRAINER_KPI_SUMMARY.activeWorkoutPlans}
          trend="Demo routines"
          trendTone="neutral"
          icon={Dumbbell}
          accent="teal"
          onClick={() => handlePendingAction('Manage Workouts')}
        />
        <KpiCard
          label="Active Diet Plans"
          value={DEMO_TRAINER_KPI_SUMMARY.activeDietPlans}
          trend="Demo nutrition"
          trendTone="success"
          icon={Apple}
          accent="success"
          onClick={() => handlePendingAction('Manage Diet Plans')}
        />
        <KpiCard
          label="Today's Check-ins"
          value={DEMO_TRAINER_KPI_SUMMARY.todaysCheckIns}
          trend="Demo QR scans"
          trendTone="warning"
          icon={QrCode}
          accent="navy"
        />
      </div>

      {/* Quick Actions + Recent Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title="Quick Actions"
          subtitle="Jump to core coaching workflows"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            <Button
              variant="secondary"
              icon={Users}
              className="justify-start w-full"
              onClick={() => navigate('/trainer/members')}
            >
              View Members
            </Button>
            <Button
              variant="primary"
              icon={Dumbbell}
              className="justify-start w-full"
              onClick={() => handlePendingAction('Manage Workouts')}
            >
              Manage Workouts
            </Button>
            <Button
              variant="teal"
              icon={ClipboardList}
              className="justify-start w-full"
              onClick={() => handlePendingAction('Manage Diet Plans')}
            >
              Manage Diet Plans
            </Button>
            <Button
              variant="navy"
              icon={TrendingUp}
              className="justify-start w-full"
              onClick={() => handlePendingAction('Track Progress')}
            >
              Track Progress
            </Button>
          </div>
        </Card>

        <Card
          className="lg:col-span-2"
          title="Recent Attendance"
          subtitle="Sample check-in & check-out status for assigned members"
          action={<Badge tone="neutral">Demo Attendance</Badge>}
        >
          <div className="space-y-3">
            {DEMO_RECENT_ATTENDANCE.map((record) => {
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
                      <p className="text-xs font-bold text-[#14263D] truncate">
                        {record.member_name}{' '}
                        <span className="font-normal text-slate-400">({record.member_code})</span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {record.session_label} · In: {record.check_in_time}
                        {record.check_out_time ? ` · Out: ${record.check_out_time}` : ''}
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
        </Card>
      </div>

      {/* Recent Member Activity Table */}
      <Card
        title="Recent Member Activity"
        subtitle={`Demonstration roster activity (${filteredActivity.length} of ${DEMO_RECENT_MEMBER_ACTIVITY.length} shown)`}
        noPadding
        action={
          <div className="w-56">
            <Input
              icon={Search}
              placeholder="Filter demo activity..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
            />
          </div>
        }
      >
        <Table
          columns={activityColumns}
          data={filteredActivity}
          emptyTitle="No matching member activity"
          emptyDescription="Try clearing your search filter to view all demonstration member records."
        />
      </Card>
    </div>
  );
}
