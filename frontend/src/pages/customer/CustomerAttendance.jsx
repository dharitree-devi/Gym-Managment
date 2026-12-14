import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  QrCode,
  RefreshCw,
  Copy,
  Clock,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  Calendar,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { attendanceApi } from '../../api/endpoints';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  LoadingState,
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

function formatTime(dateInput) {
  if (!dateInput) return '—';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(checkIn, checkOut) {
  if (!checkIn || !checkOut) return '—';
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return '—';
  const totalMins = Math.round(diffMs / 60000);
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export default function CustomerAttendance() {
  const {
    currentUser,
    activeGym,
    apiMode,
    isInitializing,
    members = [],
    attendance = [],
  } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveAttendance, setLiveAttendance] = useState([]);

  const [issuedTokenData, setIssuedTokenData] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [minting, setMinting] = useState(false);
  const [checkingOutId, setCheckingOutId] = useState(null);

  const loadLiveAttendance = useCallback(async () => {
    if (apiMode !== 'live' || !currentUser) return;
    setLiveLoading(true);
    setLiveError('');
    try {
      const res = await attendanceApi.list();
      setLiveAttendance(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setLiveError(err.message || 'Unable to load your attendance history.');
    } finally {
      setLiveLoading(false);
    }
  }, [apiMode, currentUser]);

  useEffect(() => {
    if (apiMode === 'live' && currentUser) {
      loadLiveAttendance();
    }
  }, [apiMode, currentUser, loadLiveAttendance]);

  // Live countdown timer for minted QR token
  useEffect(() => {
    if (!issuedTokenData || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [issuedTokenData, secondsLeft]);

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

  // Strictly scope attendance history to the logged-in customer
  const customerAttendance = useMemo(() => {
    const source =
      apiMode === 'live'
        ? liveAttendance
        : demoMemberProfile
        ? attendance.filter((a) => a.member_id === demoMemberProfile.id)
        : [];
    return [...source].sort(
      (a, b) => new Date(b.check_in_at).getTime() - new Date(a.check_in_at).getTime()
    );
  }, [apiMode, liveAttendance, attendance, demoMemberProfile]);

  const attendanceThisMonth = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return customerAttendance.filter((a) => {
      const d = new Date(a.check_in_at);
      return !Number.isNaN(d.getTime()) && d.getFullYear() === y && d.getMonth() === m;
    }).length;
  }, [customerAttendance]);

  const openSession = useMemo(
    () =>
      customerAttendance.find(
        (a) => a.status === 'CHECKED_IN' && !a.check_out_at
      ) || null,
    [customerAttendance]
  );

  const lastVisit = customerAttendance[0] || null;

  const handleGenerateQr = async () => {
    if (apiMode !== 'live') {
      toast.info(
        'Live FastAPI backend is required to mint a signed QR check-in token.',
        'Live Backend Required'
      );
      return;
    }

    setMinting(true);
    try {
      const res = await attendanceApi.generateQrToken();
      const data = res.data;
      setIssuedTokenData(data);
      const diffSec = Math.max(
        1,
        Math.round((new Date(data.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diffSec);
      toast.success('Generated short-lived QR check-in token.');
    } catch (err) {
      toast.error(err.message || 'Could not generate QR token.', 'QR Request Rejected');
    } finally {
      setMinting(false);
    }
  };

  const handleCopyToken = async () => {
    if (!issuedTokenData?.qr_token) return;
    try {
      await navigator.clipboard.writeText(issuedTokenData.qr_token);
      toast.info('QR token copied to clipboard.');
    } catch {
      toast.info('Select and copy the QR token manually.');
    }
  };

  const handleCheckOut = async (record) => {
    if (apiMode !== 'live') return;
    setCheckingOutId(record.id);
    try {
      const res = await attendanceApi.checkOut(record.id);
      setLiveAttendance((prev) =>
        prev.map((a) => (a.id === record.id ? { ...a, ...res.data } : a))
      );
      toast.success('Checked out of your gym session.');
    } catch (err) {
      toast.error(err.message || 'Could not complete check-out.');
    } finally {
      setCheckingOutId(null);
    }
  };

  if (isInitializing || (apiMode === 'live' && liveLoading)) {
    return <LoadingState message="Loading your QR attendance workspace..." />;
  }

  if (!currentUser) {
    return (
      <ErrorState
        title="Customer Session Unavailable"
        message="Please sign in again to access QR check-in and attendance history."
      />
    );
  }

  if (apiMode === 'live' && liveError) {
    return (
      <ErrorState
        title="Could Not Load Attendance"
        message={liveError}
        onRetry={loadLiveAttendance}
      />
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const columns = [
    {
      key: 'check_in_at',
      header: 'Visit Date',
      render: (a) => (
        <span className="font-semibold text-[#14263D]">{formatDisplayDate(a.check_in_at)}</span>
      ),
    },
    {
      key: 'check_in_time',
      header: 'Check-In',
      render: (a) => <span className="text-xs text-slate-700">{formatTime(a.check_in_at)}</span>,
    },
    {
      key: 'check_out_at',
      header: 'Check-Out',
      render: (a) =>
        a.check_out_at ? (
          <span className="text-xs text-slate-600">{formatTime(a.check_out_at)}</span>
        ) : (
          <span className="text-[11px] text-[#0F766E] font-medium italic">In gym</span>
        ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (a) => (
        <span className="text-xs text-slate-600">
          {formatDuration(a.check_in_at, a.check_out_at)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => (
        <Badge tone={a.status === 'CHECKED_IN' ? 'teal' : 'success'} dot>
          {a.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Session',
      align: 'right',
      render: (a) =>
        a.status === 'CHECKED_IN' && !a.check_out_at && apiMode === 'live' ? (
          <Button
            size="sm"
            variant="secondary"
            icon={LogOut}
            loading={checkingOutId === a.id}
            onClick={() => handleCheckOut(a)}
          >
            Check Out
          </Button>
        ) : (
          <span className="text-[11px] text-slate-400">
            {a.status === 'CHECKED_IN' ? 'Open (Demo)' : 'Closed'}
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-[#14263D]">QR Check-In &amp; Attendance</h1>
            <Badge tone="teal" dot>
              {activeGym?.name || 'Gym Member'}
            </Badge>
            {apiMode === 'demo' && <Badge tone="warning">Demo Data</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate your short-lived gym QR pass, check out from active sessions, and review visit history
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
            <strong className="text-[#14263D]">Demonstration Mode:</strong> Showing your existing
            demo attendance history. Live backend connection (`POST /api/v1/attendance/qr-token`) is
            required to generate signed QR tokens—no fake QR tokens are created here.
          </span>
        </div>
      )}

      {/* Four KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Attendance This Month"
          value={attendanceThisMonth}
          trend="Current calendar month"
          trendTone="success"
          icon={Calendar}
          accent="blue"
        />
        <KpiCard
          label="Total Visits"
          value={customerAttendance.length}
          trend="Recorded gym sessions"
          trendTone="neutral"
          icon={CheckCircle2}
          accent="success"
        />
        <KpiCard
          label="Active Session"
          value={openSession ? 'Checked In' : 'None'}
          trend={
            openSession ? `Since ${formatTime(openSession.check_in_at)}` : 'No open check-in'
          }
          trendTone={openSession ? 'warning' : 'neutral'}
          icon={Clock}
          accent="teal"
        />
        <KpiCard
          label="Last Visit"
          value={lastVisit ? formatDisplayDate(lastVisit.check_in_at) : '—'}
          trend={lastVisit ? lastVisit.status : 'No visits yet'}
          trendTone="neutral"
          icon={QrCode}
          accent="navy"
        />
      </div>

      {/* QR Pass + Active Session & History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer QR Pass Card */}
        <Card
          title="My QR Entry Pass"
          subtitle="POST /api/v1/attendance/qr-token"
          action={
            issuedTokenData && (
              <Badge tone={secondsLeft > 0 ? 'success' : 'danger'} dot>
                {secondsLeft > 0 ? `${mins}:${secs}` : 'Expired'}
              </Badge>
            )
          }
        >
          <div className="space-y-4">
            <div className="flex flex-col items-center text-center py-2">
              <div
                className={`p-4 rounded-card border-2 ${
                  issuedTokenData && secondsLeft > 0
                    ? 'border-[#14263D] bg-white'
                    : 'border-slate-200 bg-slate-50 opacity-60'
                }`}
              >
                <QrCode className="w-28 h-28 text-[#14263D]" strokeWidth={1.5} />
              </div>
              {issuedTokenData && (
                <p className="text-[11px] text-slate-500 mt-2">
                  Expires at {formatTime(issuedTokenData.expires_at)} (
                  {secondsLeft > 0 ? `${mins}:${secs} remaining` : 'Expired'})
                </p>
              )}
            </div>

            {issuedTokenData && (
              <div className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-interactive flex items-center justify-between gap-2">
                <code className="text-[11px] font-mono font-bold text-[#14263D] truncate">
                  {issuedTokenData.qr_token}
                </code>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="text-slate-500 hover:text-[#2563EB] p-1"
                  title="Copy QR token"
                  aria-label="Copy QR token"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            )}

            <Button
              variant="teal"
              className="w-full"
              icon={RefreshCw}
              loading={minting}
              disabled={apiMode !== 'live'}
              onClick={handleGenerateQr}
            >
              {issuedTokenData ? 'Regenerate QR Pass' : 'Generate QR Pass'}
            </Button>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] flex-shrink-0 mt-0.5" />
              <span>
                Present this short-lived token to your Gym Admin or Trainer to verify check-in at the
                front desk.
              </span>
            </div>
          </div>
        </Card>

        {/* Check-In Confirmation / Open Session + Attendance History */}
        <div className="lg:col-span-2 space-y-6">
          {openSession && (
            <Card
              title="Active Gym Session"
              subtitle={`Checked in on ${formatDisplayDate(openSession.check_in_at)} at ${formatTime(openSession.check_in_at)}`}
              action={
                <Badge tone="teal" dot>
                  CHECKED_IN
                </Badge>
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Your check-in has been verified. Use Check Out when you finish your workout.
                </p>
                {apiMode === 'live' && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={LogOut}
                    loading={checkingOutId === openSession.id}
                    onClick={() => handleCheckOut(openSession)}
                  >
                    Check Out Now
                  </Button>
                )}
              </div>
            </Card>
          )}

          <Card
            title="Attendance History"
            subtitle={`Showing ${customerAttendance.length} personal check-in ${
              customerAttendance.length === 1 ? 'record' : 'records'
            }`}
            noPadding
          >
            <Table
              columns={columns}
              data={customerAttendance}
              emptyTitle="No attendance records yet"
              emptyDescription="Once your QR pass is verified at the gym front desk, your check-in and check-out history will appear here."
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
