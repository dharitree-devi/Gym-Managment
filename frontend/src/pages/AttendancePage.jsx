import React, { useEffect, useMemo, useState } from 'react';
import { QrCode, RefreshCw, Copy, CheckCircle2, Search, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input, Select, Table } from '../components/ui';

export default function AttendancePage() {
  const {
    activeGym,
    members,
    attendance,
    searchQuery,
    generateMemberQrToken,
    checkInWithQrToken,
    checkOutAttendance,
  } = useAuth();
  const toast = useToast();

  const [selectedMemberId, setSelectedMemberId] = useState(members[0] ? String(members[0].id) : '');
  const [issuedTokenData, setIssuedTokenData] = useState(null);
  const [qrInput, setQrInput] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [localSearch, setLocalSearch] = useState('');

  useEffect(() => {
    if (!issuedTokenData || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [issuedTokenData, secondsLeft]);

  const handleGenerateToken = async () => {
    const member = members.find((m) => String(m.id) === String(selectedMemberId));
    try {
      const data = await generateMemberQrToken(member);
      setIssuedTokenData(data);
      setQrInput(data.qr_token);
      const diffSec = Math.max(
        1,
        Math.round((new Date(data.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diffSec);
      toast.success(`Issued short-lived QR token for ${member.full_name}.`);
    } catch (err) {
      toast.error(err.message || 'Could not generate QR token.', 'QR Token Rejected');
    }
  };

  const handleCopy = async () => {
    if (!issuedTokenData?.qr_token) return;
    try {
      await navigator.clipboard.writeText(issuedTokenData.qr_token);
      toast.info('QR token copied to clipboard.');
    } catch {
      toast.info(`Token: ${issuedTokenData.qr_token}`);
    }
  };

  const handleVerifyCheckIn = async (e) => {
    e.preventDefault();
    if (!qrInput.trim()) {
      toast.error('Paste or generate a QR token first.');
      return;
    }
    const member = members.find((m) => String(m.id) === String(selectedMemberId));
    try {
      const entry = await checkInWithQrToken(qrInput.trim(), member);
      toast.success(`Checked in ${entry.member_name} (#${entry.id}).`, 'Attendance Recorded');
    } catch (err) {
      toast.error(err.message || 'QR verification failed.', 'Check-In Rejected');
    }
  };

  const handleCheckOut = async (record) => {
    try {
      await checkOutAttendance(record.id);
      toast.info(`Checked out ${record.member_name || `Member #${record.member_id}`}.`);
    } catch (err) {
      toast.error(err.message || 'Check-out failed.');
    }
  };

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();
  const filteredAttendance = useMemo(() => {
    return attendance.filter((a) => {
      const name = (a.member_name || `Member #${a.member_id}`).toLowerCase();
      const code = (a.member_code || '').toLowerCase();
      return !combinedQuery || name.includes(combinedQuery) || code.includes(combinedQuery);
    });
  }, [attendance, combinedQuery]);

  const columns = [
    {
      key: 'member_name',
      header: 'Member',
      render: (a) => (
        <div>
          <p className="font-bold text-[#14263D]">{a.member_name || `Member #${a.member_id}`}</p>
          <p className="text-[11px] text-slate-500">{a.member_code || `ID ${a.member_id}`}</p>
        </div>
      ),
    },
    {
      key: 'check_in_at',
      header: 'Check-In',
      render: (a) => (
        <span className="text-slate-700 font-medium">
          {new Date(a.check_in_at).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'check_out_at',
      header: 'Check-Out',
      render: (a) =>
        a.check_out_at ? (
          <span className="text-slate-500">
            {new Date(a.check_out_at).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        ) : (
          <span className="text-[11px] text-slate-400 italic">In gym</span>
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
        a.status === 'CHECKED_IN' ? (
          <Button size="sm" variant="secondary" icon={LogOut} onClick={() => handleCheckOut(a)}>
            Check Out
          </Button>
        ) : (
          <span className="text-[11px] text-slate-400">Closed</span>
        ),
    },
  ];

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">Attendance Overview &amp; QR Check-In</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Aligned with Ashish&apos;s `/api/v1/attendance/qr-token`, `/check-in`, and `/check-out` contracts
          </p>
        </div>
        <Button variant="primary" icon={RefreshCw} onClick={handleGenerateToken}>
          Generate Member QR Token
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Member QR Token Minting */}
        <Card
          title="Issue Member QR Pass"
          subtitle={`POST /attendance/qr-token (${activeGym?.name || 'Gym'})`}
          action={
            issuedTokenData && (
              <Badge tone={secondsLeft > 0 ? 'success' : 'danger'} dot>
                {secondsLeft > 0 ? `${mins}:${secs}` : 'Expired'}
              </Badge>
            )
          }
        >
          <div className="space-y-4">
            <Select
              label="Active Member"
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              options={members.map((m) => ({
                value: String(m.id),
                label: `${m.full_name} (${m.member_code}) — ${m.is_active ? 'Active' : 'Inactive'}`,
              }))}
            />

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
            </div>

            {issuedTokenData && (
              <div className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-interactive flex items-center justify-between gap-2">
                <code className="text-[11px] font-mono font-bold text-[#14263D] truncate">
                  {issuedTokenData.qr_token}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-slate-500 hover:text-[#2563EB] p-1"
                  title="Copy token"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            )}

            <Button variant="teal" className="w-full" icon={QrCode} onClick={handleGenerateToken}>
              Mint Short-Lived QR
            </Button>
          </div>
        </Card>

        {/* Check-in Verification + Attendance Overview Table */}
        <div className="lg:col-span-2 space-y-6">
          <Card
            title="Verify Member QR Check-In"
            subtitle="POST /api/v1/attendance/check-in — verifies signature, gym_id, replay jti, and open session"
          >
            <form onSubmit={handleVerifyCheckIn} className="flex flex-col sm:flex-row items-end gap-3">
              <div className="flex-1 w-full">
                <Input
                  label="Member QR Token"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Paste scanned member QR token..."
                />
              </div>
              <Button type="submit" variant="primary" icon={CheckCircle2} className="w-full sm:w-auto">
                Verify Check-In
              </Button>
            </form>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <span>Replayed QR tokens and inactive memberships are rejected with 409 / 403.</span>
            </div>
          </Card>

          <Card
            title="Gym Attendance History"
            subtitle={`Showing ${filteredAttendance.length} attendance sessions`}
            noPadding
            action={
              <div className="w-48">
                <Input
                  icon={Search}
                  placeholder="Search member..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                />
              </div>
            }
          >
            <Table columns={columns} data={filteredAttendance} />
          </Card>
        </div>
      </div>
    </div>
  );
}
