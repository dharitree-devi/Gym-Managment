import React, { useMemo } from 'react';
import { IndianRupee, Download, TrendingUp, CreditCard, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, HeroBanner, KpiCard, Table } from '../components/ui';

export default function SuperAdminRevenuePage() {
  const { gyms, members, allPayments } = useAuth();
  const toast = useToast();

  const paidPayments = useMemo(
    () => allPayments.filter((p) => p.status === 'PAID' || p.status === 'SUCCESS'),
    [allPayments]
  );
  const totalVolume = paidPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const methodStats = useMemo(() => {
    const methods = ['UPI', 'CASH', 'CARD_POS', 'ONLINE'];
    return methods.map((method) => {
      const txns = paidPayments.filter((p) => p.payment_method === method);
      const amount = txns.reduce((s, p) => s + Number(p.amount || 0), 0);
      const pct = totalVolume > 0 ? Math.round((amount / totalVolume) * 100) : 0;
      return { method, count: txns.length, amount, pct };
    });
  }, [paidPayments, totalVolume]);

  const tenantRows = useMemo(() => {
    return gyms.map((gym) => {
      const gymTxns = paidPayments.filter((p) => p.gym_id === gym.id);
      const gymVolume = gymTxns.reduce((s, p) => s + Number(p.amount || 0), 0);
      const memberCount = members.filter((m) => m.gym_id === gym.id).length;
      return {
        id: gym.id,
        name: gym.name,
        is_active: gym.is_active,
        memberCount,
        txnCount: gymTxns.length,
        volume: gymVolume,
        sharePct: totalVolume > 0 ? ((gymVolume / totalVolume) * 100).toFixed(1) : '0.0',
      };
    });
  }, [gyms, members, paidPayments, totalVolume]);

  const handleExportCsv = () => {
    const header = 'Gym ID,Gym Name,Status,Members,Transactions,Verified Revenue (INR),Share %\n';
    const body = tenantRows
      .map(
        (r) =>
          `"${r.id}","${r.name}","${r.is_active ? 'Active' : 'Suspended'}","${r.memberCount}","${r.txnCount}","${r.volume.toFixed(2)}","${r.sharePct}%"`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jovix-platform-revenue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported platform revenue summary CSV.');
  };

  const columns = [
    {
      key: 'name',
      header: 'Gym Tenant',
      render: (r) => <span className="font-bold text-[#14263D]">{r.name}</span>,
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.is_active ? 'success' : 'danger'} dot>
          {r.is_active ? 'Active' : 'Suspended'}
        </Badge>
      ),
    },
    {
      key: 'memberCount',
      header: 'Members',
      render: (r) => <span className="font-semibold text-slate-700">{r.memberCount}</span>,
    },
    {
      key: 'txnCount',
      header: 'Transactions',
      render: (r) => <span className="font-semibold text-slate-700">{r.txnCount}</span>,
    },
    {
      key: 'volume',
      header: 'Verified Volume',
      render: (r) => (
        <span className="font-extrabold text-[#14263D]">
          ₹{r.volume.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'sharePct',
      header: 'Platform Share',
      render: (r) => <Badge tone="info">{r.sharePct}%</Badge>,
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <HeroBanner
        compact
        imageSrc="/images/fitness-studio.jpg"
        imageAlt="Platform Revenue Analytics"
        badge={<Badge tone="info" dot>SaaS Telemetry</Badge>}
        title="Platform Revenue Summary"
        subtitle="Aggregate payment volume across all gym tenants and payment channels."
        actions={
          <Button variant="secondary" icon={Download} onClick={handleExportCsv}>
            Export Summary CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          label="Gross Platform Volume"
          value={`₹${totalVolume.toLocaleString('en-IN')}`}
          trend={`${allPayments.length} verified txns`}
          icon={IndianRupee}
          accent="success"
        />
        <KpiCard
          label="Contributing Gyms"
          value={tenantRows.filter((r) => r.volume > 0).length}
          trend={`of ${gyms.length} tenants`}
          trendTone="neutral"
          icon={Building2}
          accent="blue"
        />
        <KpiCard
          label="Avg Ticket Size"
          value={`₹${
            allPayments.length ? Math.round(totalVolume / allPayments.length).toLocaleString('en-IN') : 0
          }`}
          trend="INR NUMERIC(12,2)"
          trendTone="neutral"
          icon={TrendingUp}
          accent="teal"
        />
      </div>

      <Card title="Payment Channel Breakdown" subtitle="Distribution across Cash, UPI, Card, and Online Sandbox">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {methodStats.map((m) => (
            <div key={m.method} className="p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#14263D] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" />
                  {m.method}
                </span>
                <Badge tone="teal">{m.pct}%</Badge>
              </div>
              <p className="text-lg font-extrabold text-[#14263D]">
                ₹{m.amount.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500">{m.count} transactions</p>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Revenue by Gym Tenant" subtitle="Tenant-level aggregate totals" noPadding>
        <Table columns={columns} data={tenantRows} />
      </Card>
    </div>
  );
}
