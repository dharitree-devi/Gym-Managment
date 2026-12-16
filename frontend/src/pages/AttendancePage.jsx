import React, { useEffect, useMemo, useState } from 'react';
import { QrCode, RefreshCw, Copy, CheckCircle2, Search, ShieldCheck, LogOut, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, HeroBanner, Input, KpiCard, QrBarcodePass, Select, Table } from '../components/ui';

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

  // Auto-generate an initial QR & Barcode pass for the first active member so the pass is visible immediately
  useEffect(() => {
    if (issuedTokenData || !members.length) return;
    const firstActive = members.find((m) => m.is_active);
    if (!firstActive) return;
    generateMemberQrToken(firstActive)
      .then((data) => {
        setSelectedMemberId(String(firstActive.id));
        setIssuedTokenData(data);
        setQrInput(data.qr_token);
        const diffSec = Math.max(
          1,
          Math.round((new Date(data.expires_at).getTime() - Date.now()) / 1000)
        );
        setSecondsLeft(diffSec);
      })
      .catch(() => {});
  }, [members, issuedTokenData, generateMemberQrToken]);

  useEffect(() => {
    if (!issuedTokenData || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [issuedTokenData, secondsLeft]);

  const selectedMember = members.find((m) => String(m.id) === String(selectedMemberId));

  const handleGenerateToken = async (targetMember = selectedMember) => {
    try {
      const data = await generateMemberQrToken(targetMember);
      setIssuedTokenData(data);
      setQrInput(data.qr_token);
      const diffSec = Math.max(
        1,
        Math.round((new Date(data.expires_at).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diffSec);
      toast.success(`Generated scannable QR & Barcode pass for ${targetMember.full_name}.`);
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
    try {
      const entry = await checkInWithQrToken(qrInput.trim(), selectedMember);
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

  const currentlyCheckedIn = attendance.filter((a) => a.status === 'CHECKED_IN').length;
  const checkedOutCount = attendance.filter((a) => a.status === 'CHECKED_OUT').length;

  const columns = [
    {
      key: 'member_name',
      header: 'Member',
      render: (a) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#14263D] text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">
            {(a.member_name || 'M').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-[#14263D]">{a.member_name || `Member #${a.member_id}`}</p>
            <p className="text-[11px] text-slate-500">{a.member_code || `ID ${a.member_id}`}</p>
          </div>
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
          <span className="text-[11px] text-[#0F766E] font-semibold">On gym floor</span>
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
      <HeroBanner
        compact
        imageSrc="/images/gym-reception.jpg"
        imageAlt="Front Desk QR Check-In"
        badge={<Badge tone="teal" dot>Reception &amp; Access Control</Badge>}
        title="Attendance Overview & QR / Barcode Pass"
        subtitle="Generate scannable QR codes & Code-128 barcodes for members, verify check-ins, and monitor active floor capacity."
        actions={
          <Button variant="primary" icon={RefreshCw} onClick={() => handleGenerateToken()}>
            Regenerate QR &amp; Barcode
          </Button>
        }
      />

      {/* Floor KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          label="Currently Checked In"
          value={currentlyCheckedIn}
          trend="On gym floor now"
          trendTone="success"
          icon={Users}
          accent="teal"
        />
        <KpiCard
          label="Completed Sessions"
          value={checkedOutCount}
          trend="Checked out"
          trendTone="neutral"
          icon={CheckCircle2}
          accent="blue"
        />
        <KpiCard
          label="Total Records"
          value={attendance.length}
          trend="Replay protected"
          trendTone="success"
          icon={QrCode}
          accent="navy"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real Scannable QR Code + Code-128 Barcode Pass */}
        <Card
          title="Scannable Member QR & Barcode"
          subtitle={`Short-lived pass (${activeGym?.name || 'Gym'})`}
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
              label="Select Member"
              value={selectedMemberId}
              onChange={(e) => {
                setSelectedMemberId(e.target.value);
                const m = members.find((item) => String(item.id) === e.target.value);
                if (m && m.is_active) handleGenerateToken(m);
              }}
              options={members.map((m) => ({
                value: String(m.id),
                label: `${m.full_name} (${m.member_code}) — ${m.is_active ? 'Active' : 'Inactive'}`,
              }))}
            />

            {issuedTokenData ? (
              <QrBarcodePass
                token={issuedTokenData.qr_token}
                memberName={selectedMember?.full_name}
                memberCode={selectedMember?.member_code}
                gymName={activeGym?.name}
                expiresAt={issuedTokenData.expires_at}
                isExpired={secondsLeft <= 0}
              />
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-[#E2E8F0] rounded-card">
                Select an active member and click Generate to create a scannable QR &amp; Barcode pass.
              </div>
            )}

            {issuedTokenData && (
              <div className="w-full p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-interactive flex items-center justify-between gap-2">
                <code className="text-[10px] font-mono font-bold text-[#14263D] truncate">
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

            <Button variant="teal" className="w-full" icon={QrCode} onClick={() => handleGenerateToken()}>
              Issue New QR &amp; Barcode
            </Button>
          </div>
        </Card>

        {/* Check-in Verification + Attendance Overview Table */}
        <div className="lg:col-span-2 space-y-6">
          <Card
            title="Verify Member Check-In"
            subtitle="POST /api/v1/attendance/check-in — validates signature, gym_id, replay jti, and active membership"
          >
            <form onSubmit={handleVerifyCheckIn} className="flex flex-col sm:flex-row items-end gap-3">
              <div className="flex-1 w-full">
                <Input
                  label="Scanned QR / Pass Token"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Scan or paste member QR token..."
                />
              </div>
              <Button type="submit" variant="primary" icon={CheckCircle2} className="w-full sm:w-auto">
                Verify Check-In
              </Button>
            </form>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
              <span>Replayed tokens and inactive memberships are automatically rejected.</span>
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
