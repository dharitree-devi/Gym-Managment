import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Dumbbell,
  AlertCircle,
  Search,
  Eye,
  Mail,
  Phone,
  Calendar,
  ArrowLeft,
  Info,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button, Card, Input, KpiCard, Modal, Select, Table } from '../../components/ui';

/**
 * Demonstration assigned-member dataset for Trainer UI development.
 * No live backend API calls are made on this page yet.
 */
const DEMO_ASSIGNED_MEMBERS = [
  {
    id: 1,
    member_code: 'FPG-001',
    full_name: 'Rahul Sharma',
    email: 'rahul.sharma@example.com',
    phone: '+91 98765 44401',
    membership_plan: 'VIP Premium Tier',
    membership_status: 'ACTIVE',
    membership_end: '2027-11-01',
    workout_plan: 'Hypertrophy Upper/Lower Split',
    has_active_workout: true,
    diet_plan: 'Lean Muscle 2,600 kcal',
    last_activity: 'Logged Day 3 Push Session · 35 mins ago',
    needs_attention: false,
    attention_reason: null,
    goal: 'Lean Muscle Gain (Target: 76 kg)',
    notes: 'Consistent 5 days/week attendance; progressing smoothly on bench press.',
  },
  {
    id: 2,
    member_code: 'FPG-002',
    full_name: 'Priya Singh',
    email: 'priya.singh@example.com',
    phone: '+91 98765 44402',
    membership_plan: 'Standard Fitness Tier',
    membership_status: 'ACTIVE',
    membership_end: '2027-01-15',
    workout_plan: 'HIIT & Core Conditioning',
    has_active_workout: true,
    diet_plan: 'Balanced Fat Loss 1,850 kcal',
    last_activity: 'Updated Body Weight (61.4 kg) · 2 hrs ago',
    needs_attention: false,
    attention_reason: null,
    goal: 'Endurance & Core Conditioning',
    notes: 'Responds well to interval circuits; keep rest intervals at 45 seconds.',
  },
  {
    id: 3,
    member_code: 'FPG-006',
    full_name: 'Karan Mohanty',
    email: 'karan.mohanty@example.com',
    phone: '+91 98765 44406',
    membership_plan: 'VIP Premium Tier',
    membership_status: 'ACTIVE',
    membership_end: '2027-04-20',
    workout_plan: 'Strength Foundation 5x5',
    has_active_workout: true,
    diet_plan: 'Strength Surplus 2,800 kcal',
    last_activity: 'Completed Squat Progression · Yesterday',
    needs_attention: true,
    attention_reason: 'Form review requested for heavy deadlift week',
    goal: 'Compound Strength & Mobility',
    notes: 'Schedule 10-min lower-back mobility warm-up before deadlifts.',
  },
  {
    id: 4,
    member_code: 'FPG-008',
    full_name: 'Ananya Das',
    email: 'ananya.das@example.com',
    phone: '+91 98765 44408',
    membership_plan: 'Standard Fitness Tier',
    membership_status: 'ACTIVE',
    membership_end: '2026-12-28',
    workout_plan: null,
    has_active_workout: false,
    diet_plan: 'High-Protein Vegetarian 1,750 kcal',
    last_activity: 'Missed scheduled weigh-in · 3 days ago',
    needs_attention: true,
    attention_reason: 'No active workout plan assigned & missed weigh-in',
    goal: 'Fat Loss & Posture Improvement',
    notes: 'Needs updated 4-day beginner workout split assigned this week.',
  },
  {
    id: 5,
    member_code: 'FPG-011',
    full_name: 'Suresh Nayak',
    email: 'suresh.nayak@example.com',
    phone: '+91 98765 44411',
    membership_plan: 'Basic Monthly Tier',
    membership_status: 'INACTIVE',
    membership_end: '2026-12-01',
    workout_plan: 'General Mobility & Cardio',
    has_active_workout: false,
    diet_plan: null,
    last_activity: 'Last check-in · 12 days ago',
    needs_attention: true,
    attention_reason: 'Inactive membership; renewal follow-up needed',
    goal: 'General Fitness & Stamina',
    notes: 'Membership expired on 2026-12-01; remind member at front desk.',
  },
];

export default function TrainerMembers() {
  const { activeGym, searchQuery } = useAuth();
  const navigate = useNavigate();

  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedMember, setSelectedMember] = useState(null);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredMembers = useMemo(() => {
    return DEMO_ASSIGNED_MEMBERS.filter((m) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && m.membership_status === 'ACTIVE') ||
        (statusFilter === 'INACTIVE' && m.membership_status !== 'ACTIVE') ||
        (statusFilter === 'ATTENTION' && m.needs_attention);

      const matchesQuery =
        !combinedQuery ||
        m.full_name.toLowerCase().includes(combinedQuery) ||
        m.member_code.toLowerCase().includes(combinedQuery) ||
        m.email.toLowerCase().includes(combinedQuery) ||
        (m.workout_plan || '').toLowerCase().includes(combinedQuery);

      return matchesStatus && matchesQuery;
    });
  }, [statusFilter, combinedQuery]);

  const totalAssigned = DEMO_ASSIGNED_MEMBERS.length;
  const activeMembersCount = DEMO_ASSIGNED_MEMBERS.filter(
    (m) => m.membership_status === 'ACTIVE'
  ).length;
  const activeWorkoutPlansCount = DEMO_ASSIGNED_MEMBERS.filter(
    (m) => m.has_active_workout
  ).length;
  const attentionCount = DEMO_ASSIGNED_MEMBERS.filter((m) => m.needs_attention).length;

  const columns = [
    {
      key: 'full_name',
      header: 'Member Name',
      render: (m) => (
        <div>
          <p className="font-bold text-[#14263D]">{m.full_name}</p>
          <p className="text-[11px] text-slate-500">
            {m.member_code} · {m.membership_plan}
          </p>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (m) => <span className="text-xs text-slate-600">{m.email}</span>,
    },
    {
      key: 'membership_status',
      header: 'Membership Status',
      render: (m) => (
        <Badge tone={m.membership_status === 'ACTIVE' ? 'success' : 'danger'} dot>
          {m.membership_status === 'ACTIVE' ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'workout_plan',
      header: 'Workout Plan',
      render: (m) =>
        m.workout_plan ? (
          <Badge tone={m.has_active_workout ? 'info' : 'neutral'}>{m.workout_plan}</Badge>
        ) : (
          <span className="text-[11px] text-slate-400 italic">No active plan</span>
        ),
    },
    {
      key: 'last_activity',
      header: 'Last Activity',
      render: (m) => (
        <div>
          <p className="text-xs text-slate-700">{m.last_activity}</p>
          {m.needs_attention && (
            <p className="text-[10px] text-[#D97706] font-medium flex items-center gap-1 mt-0.5">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              <span>{m.attention_reason}</span>
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (m) => (
        <Button size="sm" variant="secondary" icon={Eye} onClick={() => setSelectedMember(m)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">My Members</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Tenant'}
            </Badge>
            <Badge tone="warning">Demo Data</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Assigned members roster, active workout coverage, and coaching follow-ups
          </p>
        </div>
        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/trainer')}>
          Back to Overview
        </Button>
      </div>

      {/* Demonstration Notice */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
        <span>
          <strong className="text-[#14263D]">Demonstration Data:</strong> Assigned members shown
          here are sample records for UI verification until live Trainer APIs are wired.
        </span>
      </div>

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Total Assigned Members"
          value={totalAssigned}
          trend="Sample roster"
          trendTone="neutral"
          icon={Users}
          accent="blue"
          onClick={() => setStatusFilter('ALL')}
        />
        <KpiCard
          label="Active Members"
          value={activeMembersCount}
          trend={`${totalAssigned - activeMembersCount} inactive`}
          trendTone="success"
          icon={UserCheck}
          accent="success"
          onClick={() => setStatusFilter('ACTIVE')}
        />
        <KpiCard
          label="Members With Active Workout Plans"
          value={activeWorkoutPlansCount}
          trend="Demo coverage"
          trendTone="success"
          icon={Dumbbell}
          accent="teal"
        />
        <KpiCard
          label="Members Needing Attention"
          value={attentionCount}
          trend={attentionCount > 0 ? 'Follow-up needed' : 'All clear'}
          trendTone={attentionCount > 0 ? 'warning' : 'success'}
          icon={AlertCircle}
          accent="warning"
          onClick={() => setStatusFilter('ATTENTION')}
        />
      </div>

      {/* Searchable Assigned Members Table */}
      <Card
        title="Assigned Members Directory"
        subtitle={`Showing ${filteredMembers.length} of ${totalAssigned} demonstration assigned members`}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-52">
              <Input
                icon={Search}
                placeholder="Search name, email, plan..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="w-40">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Members' },
                  { value: 'ACTIVE', label: 'Active Only' },
                  { value: 'INACTIVE', label: 'Inactive Only' },
                  { value: 'ATTENTION', label: 'Needs Attention' },
                ]}
              />
            </div>
          </div>
        }
      >
        <Table
          columns={columns}
          data={filteredMembers}
          emptyTitle="No matching assigned members"
          emptyDescription="Clear your search query or status filter to view all demonstration assigned members."
          emptyActionLabel="Reset Filters"
          onEmptyAction={() => {
            setLocalSearch('');
            setStatusFilter('ALL');
          }}
        />
      </Card>

      {/* Member Details Modal */}
      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember ? selectedMember.full_name : 'Member Details'}
        subtitle={
          selectedMember
            ? `${selectedMember.member_code} · Demonstration Assigned Member Profile`
            : ''
        }
        icon={UserCheck}
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setSelectedMember(null)}>
            Close
          </Button>
        }
      >
        {selectedMember && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  tone={selectedMember.membership_status === 'ACTIVE' ? 'success' : 'danger'}
                  dot
                >
                  {selectedMember.membership_status === 'ACTIVE'
                    ? 'Active Membership'
                    : 'Inactive Membership'}
                </Badge>
                <Badge tone="info">{selectedMember.membership_plan}</Badge>
                <Badge tone="warning">Demo Data</Badge>
              </div>
              {selectedMember.needs_attention && (
                <Badge tone="warning" dot>
                  Needs Attention
                </Badge>
              )}
            </div>

            {selectedMember.needs_attention && (
              <div className="p-3 rounded-interactive bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-slate-700">
                <AlertCircle className="w-4 h-4 text-[#D97706] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#14263D]">Attention Required</p>
                  <p className="text-slate-600 mt-0.5">{selectedMember.attention_reason}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Contact &amp; Membership
                </p>
                <p className="text-xs text-slate-700 flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#2563EB] flex-shrink-0" />
                  <span>{selectedMember.email}</span>
                </p>
                <p className="text-xs text-slate-700 flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#0F766E] flex-shrink-0" />
                  <span>{selectedMember.phone}</span>
                </p>
                <p className="text-xs text-slate-700 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                  <span>Valid until {selectedMember.membership_end}</span>
                </p>
              </div>

              <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Assigned Plans
                </p>
                <p className="text-xs text-slate-700 flex items-center gap-2">
                  <Dumbbell className="w-3.5 h-3.5 text-[#0F766E] flex-shrink-0" />
                  <span>
                    <strong className="text-[#14263D]">Workout:</strong>{' '}
                    {selectedMember.workout_plan || 'Not assigned yet'}
                  </span>
                </p>
                <p className="text-xs text-slate-700 flex items-center gap-2">
                  <ClipboardList className="w-3.5 h-3.5 text-[#2563EB] flex-shrink-0" />
                  <span>
                    <strong className="text-[#14263D]">Diet:</strong>{' '}
                    {selectedMember.diet_plan || 'Not assigned yet'}
                  </span>
                </p>
                <p className="text-xs text-slate-600">
                  <strong className="text-[#14263D]">Goal:</strong> {selectedMember.goal}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Recent Activity &amp; Coaching Notes
              </p>
              <p className="text-xs font-semibold text-[#14263D]">
                {selectedMember.last_activity}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">{selectedMember.notes}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
