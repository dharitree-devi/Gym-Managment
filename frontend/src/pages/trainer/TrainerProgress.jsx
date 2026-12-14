import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Plus,
  Search,
  Scale,
  Users,
  Activity,
  ArrowLeft,
  Info,
  Eye,
  Calendar,
  Ruler,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  Input,
  KpiCard,
  Modal,
  Select,
  Table,
  Textarea,
} from '../../components/ui';

/**
 * Demonstration assigned-member progress logs for Trainer UI development.
 * Field names align with ProgressLogCreate / ProgressLogOut contracts.
 * No live backend API calls are made on this page yet.
 */
const DEMO_MEMBER_OPTIONS = [
  { id: 1, member_code: 'FPG-001', full_name: 'Rahul Sharma' },
  { id: 2, member_code: 'FPG-002', full_name: 'Priya Singh' },
  { id: 3, member_code: 'FPG-006', full_name: 'Karan Mohanty' },
  { id: 4, member_code: 'FPG-008', full_name: 'Ananya Das' },
  { id: 5, member_code: 'FPG-011', full_name: 'Suresh Nayak' },
];

const INITIAL_DEMO_PROGRESS_LOGS = [
  {
    id: 401,
    member_id: 1,
    member_code: 'FPG-001',
    member_name: 'Rahul Sharma',
    logged_at: '2026-12-13T07:30:00Z',
    weight_kg: 74.2,
    body_fat_pct: 14.8,
    chest_cm: 103.5,
    waist_cm: 81.0,
    notes: 'Up +0.4 kg lean weight since start of December; bench strength steady.',
  },
  {
    id: 402,
    member_id: 2,
    member_code: 'FPG-002',
    member_name: 'Priya Singh',
    logged_at: '2026-12-13T08:15:00Z',
    weight_kg: 61.4,
    body_fat_pct: 22.5,
    chest_cm: 88.0,
    waist_cm: 70.5,
    notes: 'Down 0.6 kg over two weeks; HIIT recovery heart rate improved.',
  },
  {
    id: 403,
    member_id: 3,
    member_code: 'FPG-006',
    member_name: 'Karan Mohanty',
    logged_at: '2026-12-11T18:00:00Z',
    weight_kg: 82.6,
    body_fat_pct: 17.2,
    chest_cm: 108.0,
    waist_cm: 86.5,
    notes: 'Completed squat progression comfortably; focus on deadlift lockout.',
  },
  {
    id: 404,
    member_id: 1,
    member_code: 'FPG-001',
    member_name: 'Rahul Sharma',
    logged_at: '2026-12-01T07:20:00Z',
    weight_kg: 73.8,
    body_fat_pct: 15.1,
    chest_cm: 102.5,
    waist_cm: 81.5,
    notes: 'December baseline check-in before upper/lower hypertrophy block.',
  },
  {
    id: 405,
    member_id: 2,
    member_code: 'FPG-002',
    member_name: 'Priya Singh',
    logged_at: '2026-11-29T08:10:00Z',
    weight_kg: 62.0,
    body_fat_pct: 23.1,
    chest_cm: 88.5,
    waist_cm: 71.5,
    notes: 'Initial fat-loss cycle measurements.',
  },
  {
    id: 406,
    member_id: 4,
    member_code: 'FPG-008',
    member_name: 'Ananya Das',
    logged_at: '2026-12-05T17:45:00Z',
    weight_kg: 66.8,
    body_fat_pct: 27.4,
    chest_cm: 91.0,
    waist_cm: 78.0,
    notes: 'Missed follow-up weigh-in this week; schedule reassessment.',
  },
];

function roundOneDecimal(value) {
  return Math.round(Number(value) * 10) / 10;
}

function formatDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getLocalDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseOptionalMetric(rawValue, min, max) {
  const trimmed = String(rawValue ?? '').trim();
  if (trimmed === '') return { valid: true, value: null };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) {
    return { valid: false, value: null };
  }
  return { valid: true, value: roundOneDecimal(num) };
}

const EMPTY_LOG_FORM = {
  member_id: '1',
  logged_at: '2026-12-14',
  weight_kg: '',
  body_fat_pct: '',
  chest_cm: '',
  waist_cm: '',
  notes: '',
};

export default function TrainerProgress() {
  const { activeGym, searchQuery, setSearchQuery } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [logs, setLogs] = useState(INITIAL_DEMO_PROGRESS_LOGS);
  const [localSearch, setLocalSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState('ALL');

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logForm, setLogForm] = useState(EMPTY_LOG_FORM);
  const [selectedLog, setSelectedLog] = useState(null);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const sortedLogs = useMemo(
    () =>
      [...logs].sort((a, b) => {
        const timeDiff = new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime();
        if (timeDiff !== 0) return timeDiff;
        return Number(b.id) - Number(a.id);
      }),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    return sortedLogs.filter((log) => {
      const matchesMember =
        memberFilter === 'ALL' || String(log.member_id) === String(memberFilter);
      const matchesQuery =
        !combinedQuery ||
        log.member_name.toLowerCase().includes(combinedQuery) ||
        log.member_code.toLowerCase().includes(combinedQuery) ||
        (log.notes || '').toLowerCase().includes(combinedQuery);
      return matchesMember && matchesQuery;
    });
  }, [sortedLogs, memberFilter, combinedQuery]);

  const membersTrackedCount = new Set(logs.map((l) => l.member_id)).size;

  const latestWeightAverage = useMemo(() => {
    const latestByMember = new Map();
    sortedLogs.forEach((l) => {
      if (!latestByMember.has(l.member_id)) {
        latestByMember.set(l.member_id, Number(l.weight_kg));
      }
    });
    const values = Array.from(latestByMember.values());
    if (!values.length) return 0;
    return roundOneDecimal(values.reduce((sum, v) => sum + v, 0) / values.length);
  }, [sortedLogs]);

  const latestBodyFatAverage = useMemo(() => {
    const latestByMember = new Map();
    sortedLogs.forEach((l) => {
      if (!latestByMember.has(l.member_id) && l.body_fat_pct != null) {
        latestByMember.set(l.member_id, Number(l.body_fat_pct));
      }
    });
    const values = Array.from(latestByMember.values());
    if (!values.length) return 0;
    return roundOneDecimal(values.reduce((sum, v) => sum + v, 0) / values.length);
  }, [sortedLogs]);

  // Member comparison strip (latest vs earliest log for selected member)
  const memberTrendSummary = useMemo(() => {
    if (memberFilter === 'ALL') return null;
    const memberLogs = sortedLogs.filter((l) => String(l.member_id) === String(memberFilter));
    if (!memberLogs.length) return null;
    const latest = memberLogs[0];
    const baseline = memberLogs[memberLogs.length - 1];
    const weightDelta = roundOneDecimal(Number(latest.weight_kg) - Number(baseline.weight_kg));
    const bodyFatLogs = memberLogs.filter((l) => l.body_fat_pct != null);
    const latestBodyFat = bodyFatLogs.length ? Number(bodyFatLogs[0].body_fat_pct) : null;
    const baselineBodyFat =
      bodyFatLogs.length > 1 ? Number(bodyFatLogs[bodyFatLogs.length - 1].body_fat_pct) : null;
    const bfDelta =
      latestBodyFat != null && baselineBodyFat != null
        ? roundOneDecimal(latestBodyFat - baselineBodyFat)
        : null;
    return {
      memberName: latest.member_name,
      memberCode: latest.member_code,
      totalEntries: memberLogs.length,
      latest,
      latestBodyFat,
      weightDelta,
      bfDelta,
    };
  }, [sortedLogs, memberFilter]);

  const handleResetFilters = () => {
    setLocalSearch('');
    setSearchQuery('');
    setMemberFilter('ALL');
  };

  const openLogModal = () => {
    setLogForm({
      ...EMPTY_LOG_FORM,
      member_id: memberFilter !== 'ALL' ? String(memberFilter) : '1',
      logged_at: getLocalDateInputValue(),
    });
    setLogModalOpen(true);
  };

  const handleCreateLog = (e) => {
    e.preventDefault();
    const weightNum = Number(logForm.weight_kg);
    if (!Number.isFinite(weightNum) || weightNum < 1 || weightNum > 500) {
      toast.error('Please enter a valid weight in kg (between 1 and 500).');
      return;
    }

    const bodyFatResult = parseOptionalMetric(logForm.body_fat_pct, 1, 75);
    if (!bodyFatResult.valid) {
      toast.error('Please enter a valid body fat percentage (between 1% and 75%).');
      return;
    }

    const chestResult = parseOptionalMetric(logForm.chest_cm, 1, 300);
    if (!chestResult.valid) {
      toast.error('Please enter a valid chest measurement in cm (between 1 and 300).');
      return;
    }

    const waistResult = parseOptionalMetric(logForm.waist_cm, 1, 300);
    if (!waistResult.valid) {
      toast.error('Please enter a valid waist measurement in cm (between 1 and 300).');
      return;
    }

    const member =
      DEMO_MEMBER_OPTIONS.find((m) => String(m.id) === String(logForm.member_id)) ||
      DEMO_MEMBER_OPTIONS[0];
    const nextId = Math.max(400, ...logs.map((l) => l.id)) + 1;

    const newEntry = {
      id: nextId,
      member_id: member.id,
      member_code: member.member_code,
      member_name: member.full_name,
      logged_at: logForm.logged_at
        ? new Date(`${logForm.logged_at}T08:00:00Z`).toISOString()
        : new Date().toISOString(),
      weight_kg: roundOneDecimal(weightNum),
      body_fat_pct: bodyFatResult.value,
      chest_cm: chestResult.value,
      waist_cm: waistResult.value,
      notes: logForm.notes.trim() || null,
    };

    setLogs((prev) => [newEntry, ...prev]);
    setLogModalOpen(false);
    toast.success(`Logged progress entry for ${member.full_name} (demo state).`);
  };

  const columns = [
    {
      key: 'member_name',
      header: 'Member',
      render: (l) => (
        <div>
          <p className="font-bold text-[#14263D]">{l.member_name}</p>
          <p className="text-[11px] text-slate-500">{l.member_code}</p>
        </div>
      ),
    },
    {
      key: 'logged_at',
      header: 'Logged Date',
      render: (l) => <span className="text-xs text-slate-700 font-medium">{formatDate(l.logged_at)}</span>,
    },
    {
      key: 'weight_kg',
      header: 'Weight',
      render: (l) => <Badge tone="info">{l.weight_kg} kg</Badge>,
    },
    {
      key: 'body_fat_pct',
      header: 'Body Fat',
      render: (l) =>
        l.body_fat_pct != null ? (
          <Badge tone="teal">{l.body_fat_pct}%</Badge>
        ) : (
          <span className="text-[11px] text-slate-400 italic">—</span>
        ),
    },
    {
      key: 'measurements',
      header: 'Chest / Waist',
      render: (l) => (
        <span className="text-xs text-slate-600">
          {l.chest_cm != null ? `${l.chest_cm} cm` : '—'} /{' '}
          {l.waist_cm != null ? `${l.waist_cm} cm` : '—'}
        </span>
      ),
    },
    {
      key: 'notes',
      header: 'Notes',
      render: (l) => (
        <p className="text-xs text-slate-600 max-w-xs truncate">
          {l.notes || 'No notes recorded'}
        </p>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (l) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={() => setSelectedLog(l)}
          aria-label={`View progress log for ${l.member_name}`}
        >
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
            <h1 className="text-2xl font-bold text-[#14263D]">Track Progress</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Tenant'}
            </Badge>
            <Badge tone="warning">Demo Data</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Record body metrics, monitor weight &amp; composition trends, and review coaching notes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/trainer')}>
            Back to Overview
          </Button>
          <Button variant="teal" icon={Plus} onClick={openLogModal}>
            Log Progress Entry
          </Button>
        </div>
      </div>

      {/* Demonstration Notice */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
        <span>
          <strong className="text-[#14263D]">Demonstration Mode:</strong> Body measurement entries
          below update local demonstration state in memory only. No backend API calls are made yet.
        </span>
      </div>

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Total Progress Logs"
          value={logs.length}
          trend="Sample check-ins"
          trendTone="neutral"
          icon={TrendingUp}
          accent="blue"
          onClick={() => setMemberFilter('ALL')}
        />
        <KpiCard
          label="Members Tracked"
          value={membersTrackedCount}
          trend={`of ${DEMO_MEMBER_OPTIONS.length} sample members`}
          trendTone="success"
          icon={Users}
          accent="teal"
        />
        <KpiCard
          label="Avg. Latest Weight"
          value={`${latestWeightAverage} kg`}
          trend="Across tracked members"
          trendTone="neutral"
          icon={Scale}
          accent="navy"
        />
        <KpiCard
          label="Avg. Body Fat"
          value={`${latestBodyFatAverage}%`}
          trend="Latest demo readings"
          trendTone="success"
          icon={Activity}
          accent="success"
        />
      </div>

      {/* Selected Member Trend Highlight */}
      {memberTrendSummary && (
        <Card
          title={`Progress Snapshot · ${memberTrendSummary.memberName} (${memberTrendSummary.memberCode})`}
          subtitle={`Comparing latest measurement against earliest recorded entry (${memberTrendSummary.totalEntries} logs)`}
          action={
            <Button size="sm" variant="secondary" onClick={() => setMemberFilter('ALL')}>
              Show All Members
            </Button>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Latest Weight</p>
              <p className="text-lg font-extrabold text-[#14263D] mt-0.5">
                {memberTrendSummary.latest.weight_kg} kg
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Delta: {memberTrendSummary.weightDelta > 0 ? `+${memberTrendSummary.weightDelta}` : memberTrendSummary.weightDelta} kg
              </p>
            </div>
            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Latest Body Fat</p>
              <p className="text-lg font-extrabold text-[#0F766E] mt-0.5">
                {memberTrendSummary.latestBodyFat != null
                  ? `${memberTrendSummary.latestBodyFat}%`
                  : '—'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {memberTrendSummary.bfDelta != null
                  ? `Delta: ${memberTrendSummary.bfDelta > 0 ? `+${memberTrendSummary.bfDelta}` : memberTrendSummary.bfDelta}%`
                  : 'Single reading'}
              </p>
            </div>
            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Chest</p>
              <p className="text-lg font-extrabold text-[#2563EB] mt-0.5">
                {memberTrendSummary.latest.chest_cm != null
                  ? `${memberTrendSummary.latest.chest_cm} cm`
                  : '—'}
              </p>
            </div>
            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Waist</p>
              <p className="text-lg font-extrabold text-[#D97706] mt-0.5">
                {memberTrendSummary.latest.waist_cm != null
                  ? `${memberTrendSummary.latest.waist_cm} cm`
                  : '—'}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Progress Logs Table */}
      <Card
        title="Member Progress History"
        subtitle={`Showing ${filteredLogs.length} of ${logs.length} demonstration progress logs`}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <Input
                icon={Search}
                placeholder="Search member or notes..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="w-48">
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
          </div>
        }
      >
        <Table
          columns={columns}
          data={filteredLogs}
          emptyTitle={logs.length === 0 ? 'No progress logs yet' : 'No matching progress logs'}
          emptyDescription={
            logs.length === 0
              ? 'Log the first demonstration body measurement entry for an assigned member.'
              : 'Clear your search query or member filter to view all demonstration progress logs.'
          }
          emptyActionLabel={logs.length === 0 ? 'Log Progress Entry' : 'Reset Filters'}
          onEmptyAction={logs.length === 0 ? openLogModal : handleResetFilters}
        />
      </Card>

      {/* Log Progress Modal */}
      <Modal
        isOpen={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="Log Progress Entry"
        subtitle="Record demonstration body measurements for an assigned member"
        icon={TrendingUp}
      >
        <form onSubmit={handleCreateLog} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Member"
              value={logForm.member_id}
              onChange={(e) => setLogForm((p) => ({ ...p, member_id: e.target.value }))}
              options={DEMO_MEMBER_OPTIONS.map((m) => ({
                value: String(m.id),
                label: `${m.full_name} (${m.member_code})`,
              }))}
            />
            <Input
              label="Measurement Date"
              type="date"
              required
              value={logForm.logged_at}
              onChange={(e) => setLogForm((p) => ({ ...p, logged_at: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Weight (kg)"
              type="number"
              required
              min="1"
              max="500"
              step="0.1"
              value={logForm.weight_kg}
              onChange={(e) => setLogForm((p) => ({ ...p, weight_kg: e.target.value }))}
              placeholder="e.g. 72.5"
            />
            <Input
              label="Body Fat (%)"
              type="number"
              min="1"
              max="75"
              step="0.1"
              value={logForm.body_fat_pct}
              onChange={(e) => setLogForm((p) => ({ ...p, body_fat_pct: e.target.value }))}
              placeholder="e.g. 16.2"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Chest (cm)"
              type="number"
              min="1"
              max="300"
              step="0.1"
              value={logForm.chest_cm}
              onChange={(e) => setLogForm((p) => ({ ...p, chest_cm: e.target.value }))}
              placeholder="e.g. 102.0"
            />
            <Input
              label="Waist (cm)"
              type="number"
              min="1"
              max="300"
              step="0.1"
              value={logForm.waist_cm}
              onChange={(e) => setLogForm((p) => ({ ...p, waist_cm: e.target.value }))}
              placeholder="e.g. 80.5"
            />
          </div>

          <Textarea
            label="Coaching Notes"
            rows={3}
            value={logForm.notes}
            onChange={(e) => setLogForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Strength observations, recovery notes, or next target..."
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setLogModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal">
              Save Progress Entry
            </Button>
          </div>
        </form>
      </Modal>

      {/* Progress Entry Details Modal */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? `${selectedLog.member_name} · Measurement Log` : 'Log Details'}
        subtitle={
          selectedLog
            ? `${selectedLog.member_code} · ${formatDate(selectedLog.logged_at)} · Demo Data`
            : ''
        }
        icon={Ruler}
        footer={
          <Button variant="secondary" onClick={() => setSelectedLog(null)}>
            Close
          </Button>
        }
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Weight</p>
                <p className="text-base font-extrabold text-[#14263D] mt-0.5">
                  {selectedLog.weight_kg} kg
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Body Fat</p>
                <p className="text-base font-extrabold text-[#0F766E] mt-0.5">
                  {selectedLog.body_fat_pct != null ? `${selectedLog.body_fat_pct}%` : '—'}
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Chest</p>
                <p className="text-base font-extrabold text-[#2563EB] mt-0.5">
                  {selectedLog.chest_cm != null ? `${selectedLog.chest_cm} cm` : '—'}
                </p>
              </div>
              <div className="p-3 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Waist</p>
                <p className="text-base font-extrabold text-[#D97706] mt-0.5">
                  {selectedLog.waist_cm != null ? `${selectedLog.waist_cm} cm` : '—'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Coaching Notes</span>
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                {selectedLog.notes || 'No coaching notes recorded for this entry.'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
