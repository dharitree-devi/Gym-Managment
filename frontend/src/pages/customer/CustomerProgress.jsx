import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Plus,
  Scale,
  Activity,
  History,
  ArrowLeft,
  Info,
  Eye,
  Calendar,
  Ruler,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  attendanceApi,
  dietsApi,
  membershipsApi,
  paymentsApi,
  progressApi,
  workoutsApi,
} from '../../api/endpoints';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  KpiCard,
  LoadingState,
  Modal,
  Table,
  Textarea,
} from '../../components/ui';

function roundOneDecimal(value) {
  return Math.round(Number(value) * 10) / 10;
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
  logged_at: '',
  weight_kg: '',
  body_fat_pct: '',
  chest_cm: '',
  waist_cm: '',
  notes: '',
};

export default function CustomerProgress() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    members = [],
    progressLogs = [],
  } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveLogs, setLiveLogs] = useState([]);
  const [liveMemberId, setLiveMemberId] = useState(null);

  const [demoAddedLogs, setDemoAddedLogs] = useState([]);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logForm, setLogForm] = useState(EMPTY_LOG_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLiveProgress = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      const res = await progressApi.list();
      const rows = Array.isArray(res.data) ? res.data : [];
      setLiveLogs(rows);

      if (rows[0]?.member_id) {
        setLiveMemberId(rows[0].member_id);
      } else {
        // Resolve own member_id from customer-accessible endpoints without inventing an ID
        const [mRes, pRes, aRes, wRes, dRes] = await Promise.allSettled([
          membershipsApi.list(),
          paymentsApi.list(),
          attendanceApi.list(),
          workoutsApi.list(),
          dietsApi.list(),
        ]);
        const resolvedId =
          (mRes.status === 'fulfilled' && mRes.value.data?.[0]?.member_id) ||
          (pRes.status === 'fulfilled' && pRes.value.data?.[0]?.member_id) ||
          (aRes.status === 'fulfilled' && aRes.value.data?.[0]?.member_id) ||
          (wRes.status === 'fulfilled' && wRes.value.data?.[0]?.member_id) ||
          (dRes.status === 'fulfilled' && dRes.value.data?.[0]?.member_id) ||
          null;
        setLiveMemberId(resolvedId);
      }
    } catch (err) {
      setLiveError(err.message || 'Unable to load your progress records.');
    } finally {
      setLiveLoading(false);
    }
  }, [apiMode, currentUser]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadLiveProgress();
    }
  }, [apiMode, currentUser, loadLiveProgress]);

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

  const resolvedMemberId =
    apiMode === 'live' ? liveMemberId : demoMemberProfile?.id || null;

  // Strictly scope logs to the logged-in customer
  const customerLogs = useMemo(() => {
    if (apiMode === 'live') return liveLogs;
    if (!demoMemberProfile) return [];
    const base = progressLogs.filter((p) => p.member_id === demoMemberProfile.id);
    return [...demoAddedLogs, ...base];
  }, [apiMode, liveLogs, progressLogs, demoAddedLogs, demoMemberProfile]);

  const sortedLogs = useMemo(() => {
    return [...customerLogs].sort((a, b) => {
      const timeDiff = new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime();
      if (timeDiff !== 0) return timeDiff;
      return Number(b.id) - Number(a.id);
    });
  }, [customerLogs]);

  const currentLog = sortedLogs[0] || null;
  const previousLog = sortedLogs[1] || null;

  const weightDelta = useMemo(() => {
    if (!currentLog || !previousLog) return null;
    return roundOneDecimal(Number(currentLog.weight_kg) - Number(previousLog.weight_kg));
  }, [currentLog, previousLog]);

  const latestBodyFatLog = useMemo(
    () => sortedLogs.find((l) => l.body_fat_pct != null) || null,
    [sortedLogs]
  );

  // Chronological subset (up to last 8 entries) for Tailwind trend visualization
  const chartEntries = useMemo(() => {
    if (!sortedLogs.length) return [];
    const chronological = [...sortedLogs].slice(0, 8).reverse();
    const weights = chronological.map((l) => Number(l.weight_kg));
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const spread = maxW - minW;

    return chronological.map((entry) => {
      const w = Number(entry.weight_kg);
      const heightPct = spread === 0 ? 70 : Math.round(30 + ((w - minW) / spread) * 70);
      return {
        ...entry,
        weightNum: w,
        heightPct,
        label: new Date(entry.logged_at).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        }),
      };
    });
  }, [sortedLogs]);

  const openLogModal = () => {
    setLogForm({
      ...EMPTY_LOG_FORM,
      logged_at: getLocalDateInputValue(),
    });
    setLogModalOpen(true);
  };

  const handleCreateLog = async (e) => {
    e.preventDefault();

    if (!resolvedMemberId) {
      toast.error(
        'Your member profile ID could not be resolved yet. Please contact your Gym Admin.',
        'Member Profile Required'
      );
      return;
    }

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

    const loggedAtIso = logForm.logged_at
      ? new Date(`${logForm.logged_at}T12:00:00Z`).toISOString()
      : new Date().toISOString();

    if (apiMode === 'live') {
      setSubmitting(true);
      try {
        const res = await progressApi.create({
          member_id: resolvedMemberId,
          logged_at: loggedAtIso,
          weight_kg: roundOneDecimal(weightNum).toFixed(2),
          body_fat_pct:
            bodyFatResult.value != null ? bodyFatResult.value.toFixed(2) : null,
          chest_cm: chestResult.value != null ? chestResult.value.toFixed(2) : null,
          waist_cm: waistResult.value != null ? waistResult.value.toFixed(2) : null,
          notes: logForm.notes.trim() || null,
        });
        setLiveLogs((prev) => [res.data, ...prev]);
        setLogModalOpen(false);
        toast.success('Progress entry saved.');
      } catch (err) {
        toast.error(err.message || 'Could not save progress entry.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const nextId = Math.max(900, ...customerLogs.map((l) => Number(l.id) || 0)) + 1;
    const demoEntry = {
      id: nextId,
      member_id: resolvedMemberId,
      logged_at: loggedAtIso,
      weight_kg: roundOneDecimal(weightNum),
      body_fat_pct: bodyFatResult.value,
      chest_cm: chestResult.value,
      waist_cm: waistResult.value,
      notes: logForm.notes.trim() || null,
    };
    setDemoAddedLogs((prev) => [demoEntry, ...prev]);
    setLogModalOpen(false);
    toast.success('Added progress entry to local demonstration state.');
  };

  if (isInitializing || (apiMode === 'live' && liveLoading)) {
    return <LoadingState message="Loading your progress history..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Please sign in again to view your progress records."
      />
    );
  }

  if (apiMode === 'live' && liveError) {
    return (
      <ErrorState
        title="Could Not Load Progress Data"
        message={liveError}
        onRetry={loadLiveProgress}
      />
    );
  }

  const columns = [
    {
      key: 'logged_at',
      header: 'Date',
      render: (l) => (
        <span className="font-semibold text-[#14263D]">{formatDisplayDate(l.logged_at)}</span>
      ),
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
      header: 'Details',
      align: 'right',
      render: (l) => (
        <Button
          size="sm"
          variant="secondary"
          icon={Eye}
          onClick={() => setSelectedLog(l)}
          aria-label={`View progress entry from ${formatDisplayDate(l.logged_at)}`}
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
            <h1 className="text-2xl font-bold text-[#14263D]">Track My Progress</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Member'}
            </Badge>
            {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor weight trends, body-fat readings, and body measurements over time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/customer')}>
            Back to Overview
          </Button>
          <Button
            variant="teal"
            icon={Plus}
            disabled={!resolvedMemberId}
            onClick={openLogModal}
          >
            Log Progress Entry
          </Button>
        </div>
      </div>

      {/* Mode Notice */}
      {apiMode === 'demo' && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
          <span>
            <strong className="text-[#14263D]">Demonstration Mode:</strong> No progress records exist
            in local demo storage initially. You can log entries into local session state, or view
            persisted records when connected to FastAPI (`GET /api/v1/progress/`).
          </span>
        </div>
      )}

      {apiMode === 'live' && !resolvedMemberId && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-card bg-amber-50 border border-amber-200 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#D97706] flex-shrink-0" />
          <span>
            Your member profile ID could not be resolved from existing records yet. Logging a new
            entry requires an active member record linked to your account.
          </span>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Current Weight"
          value={currentLog ? `${currentLog.weight_kg} kg` : '—'}
          trend={
            currentLog ? `Logged ${formatDisplayDate(currentLog.logged_at)}` : 'No logs yet'
          }
          trendTone={currentLog ? 'success' : 'neutral'}
          icon={Scale}
          accent="blue"
        />
        <KpiCard
          label="Previous Weight"
          value={previousLog ? `${previousLog.weight_kg} kg` : '—'}
          trend={
            weightDelta !== null
              ? `${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg change`
              : 'Needs 2+ entries'
          }
          trendTone={
            weightDelta === null ? 'neutral' : weightDelta <= 0 ? 'success' : 'warning'
          }
          icon={History}
          accent="navy"
        />
        <KpiCard
          label="Body Fat %"
          value={latestBodyFatLog ? `${latestBodyFatLog.body_fat_pct}%` : '—'}
          trend={
            latestBodyFatLog
              ? `Logged ${formatDisplayDate(latestBodyFatLog.logged_at)}`
              : 'Optional metric'
          }
          trendTone={latestBodyFatLog ? 'teal' : 'neutral'}
          icon={Activity}
          accent="teal"
        />
        <KpiCard
          label="Total Entries"
          value={sortedLogs.length}
          trend={sortedLogs.length > 0 ? 'Recorded logs' : 'Start logging'}
          trendTone="neutral"
          icon={TrendingUp}
          accent="success"
        />
      </div>

      {/* Weight Trend Chart (only renders bars from real/logged records) */}
      <Card
        title="Weight Trend Over Time"
        subtitle={
          chartEntries.length > 0
            ? `Last ${chartEntries.length} recorded ${chartEntries.length === 1 ? 'entry' : 'entries'} (chronological)`
            : 'No progress entries available to plot yet'
        }
      >
        {chartEntries.length > 0 ? (
          <div className="h-48 flex items-end justify-between gap-3 pt-4">
            {chartEntries.map((item) => (
              <div key={item.id} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                <span className="text-[11px] font-bold text-[#14263D] truncate">
                  {item.weightNum} kg
                </span>
                <div className="w-full max-w-[44px] bg-slate-100 rounded-t-md h-28 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-gradient-to-t from-[#14263D] via-[#2563EB] to-[#0F766E] rounded-t-md transition-all"
                    style={{ height: `${item.heightPct}%` }}
                    title={`${item.weightNum} kg on ${item.label}`}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-500 truncate">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={TrendingUp}
            title="No progress data yet"
            description="Log your first weight and body measurement entry to visualize your progress chart over time."
            actionLabel={resolvedMemberId ? 'Log Progress Entry' : undefined}
            onAction={resolvedMemberId ? openLogModal : undefined}
          />
        )}
      </Card>

      {/* Progress History Table */}
      <Card
        title="Progress History"
        subtitle={`${sortedLogs.length} recorded ${sortedLogs.length === 1 ? 'entry' : 'entries'}`}
        noPadding
      >
        <Table
          columns={columns}
          data={sortedLogs}
          emptyTitle="No progress records yet"
          emptyDescription="Your weight, body-fat %, and chest/waist measurements will appear here as you log them."
          emptyActionLabel={resolvedMemberId ? 'Log Progress Entry' : undefined}
          onEmptyAction={resolvedMemberId ? openLogModal : undefined}
        />
      </Card>

      {/* Log Progress Entry Modal */}
      <Modal
        isOpen={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="Log Progress Entry"
        subtitle={
          apiMode === 'live'
            ? 'Saves directly to POST /api/v1/progress/'
            : 'Saves to local demonstration state only'
        }
        icon={TrendingUp}
      >
        <form onSubmit={handleCreateLog} className="space-y-4">
          <Input
            label="Measurement Date"
            type="date"
            required
            value={logForm.logged_at}
            onChange={(e) => setLogForm((p) => ({ ...p, logged_at: e.target.value }))}
          />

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
              placeholder="Optional (1 - 75)"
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
              placeholder="Optional"
            />
            <Input
              label="Waist (cm)"
              type="number"
              min="1"
              max="300"
              step="0.1"
              value={logForm.waist_cm}
              onChange={(e) => setLogForm((p) => ({ ...p, waist_cm: e.target.value }))}
              placeholder="Optional"
            />
          </div>

          <Textarea
            label="Notes"
            rows={3}
            value={logForm.notes}
            onChange={(e) => setLogForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="How did your training or energy feel this week?"
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setLogModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal" loading={submitting}>
              Save Entry
            </Button>
          </div>
        </form>
      </Modal>

      {/* Progress Details Modal */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Measurement Entry Details"
        subtitle={selectedLog ? formatDisplayDate(selectedLog.logged_at) : ''}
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
                <span>Notes</span>
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                {selectedLog.notes || 'No notes recorded for this entry.'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
