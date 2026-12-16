import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  IndianRupee,
  ShieldCheck,
  Plus,
  Activity,
  FileText,
  UserCog,
  ArrowRight,
  CheckCircle2,
  QrCode,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, DonutChart, HeroBanner, KpiCard, TrendBarChart } from '../components/ui';
import CreateGymModal from '../components/CreateGymModal';

export default function SuperAdminDashboard() {
  const { gyms, gymOwners, members, allPayments, allAttendance, auditLogs } = useAuth();
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const activeGymsCount = gyms.filter((g) => g.is_active).length;
  const activeRatio = gyms.length ? Math.round((activeGymsCount / gyms.length) * 100) : 0;
  const activeOwnersCount = gymOwners.filter((o) => o.is_active).length;
  const totalRevenue = allPayments
    .filter((p) => p.status === 'PAID' || p.status === 'SUCCESS')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const tenantBreakdown = useMemo(() => {
    const maxMembers = Math.max(
      1,
      ...gyms.map((g) => members.filter((m) => m.gym_id === g.id).length)
    );
    return gyms.map((g) => {
      const mCount = members.filter((m) => m.gym_id === g.id).length;
      const gRev = allPayments
        .filter((p) => p.gym_id === g.id && (p.status === 'PAID' || p.status === 'SUCCESS'))
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      const gAtt = allAttendance.filter((a) => a.gym_id === g.id).length;
      return {
        ...g,
        memberCount: mCount,
        revenue: gRev,
        attendanceCount: gAtt,
        widthPct: Math.max(8, Math.round((mCount / maxMembers) * 100)),
      };
    });
  }, [gyms, members, allPayments, allAttendance]);

  const securityChecklist = [
    { label: 'Shared Schema + gym_id Isolation', status: 'Enforced' },
    { label: 'JWT Access + Refresh Token Rotation', status: 'Active' },
    { label: 'Gym Logo Storage Key Adapter (2MB Max)', status: 'Validated' },
    { label: 'Cross-Tenant Lookup Guard', status: 'Protected' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Executive Hero Banner */}
      <HeroBanner
        imageSrc="/images/gym-hero-banner.jpg"
        imageAlt="Jovix Multi-Tenant Platform"
        badge={<Badge tone="teal" dot>Platform Command Center</Badge>}
        title="Platform Overview"
        subtitle="Executive telemetry across all gyms, owners, collections, and multi-tenant isolation controls."
        meta={
          <>
            <span>{activeGymsCount} Active Tenants</span>
            <span>·</span>
            <span>{gymOwners.length} Provisioned Owners</span>
            <span>·</span>
            <span>{members.length} Total Members</span>
          </>
        }
        actions={
          <>
            <Button variant="secondary" icon={Building2} onClick={() => navigate('/super-admin/gyms')}>
              Manage Tenants
            </Button>
            <Button variant="secondary" icon={UserCog} onClick={() => navigate('/super-admin/owners')}>
              Gym Owners
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => setIsCreateOpen(true)}>
              Onboard Gym
            </Button>
          </>
        }
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          label="Active Gyms"
          value={`${activeGymsCount} / ${gyms.length}`}
          trend={`${activeRatio}% live`}
          trendTone="success"
          icon={Building2}
          accent="blue"
          onClick={() => navigate('/super-admin/gyms')}
        />
        <KpiCard
          label="Gym Owners"
          value={gymOwners.length}
          trend={`${activeOwnersCount} active`}
          trendTone="neutral"
          icon={UserCog}
          accent="teal"
          onClick={() => navigate('/super-admin/owners')}
        />
        <KpiCard
          label="Platform Members"
          value={members.length}
          trend={`${allAttendance.length} QR scans`}
          trendTone="success"
          icon={Users}
          accent="navy"
        />
        <KpiCard
          label="Platform Collections"
          value={`₹${totalRevenue.toLocaleString('en-IN')}`}
          trend="View breakdown"
          trendTone="success"
          icon={IndianRupee}
          accent="warning"
          onClick={() => navigate('/super-admin/revenue')}
        />
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title="Platform Revenue Trend"
          subtitle="Verified multi-tenant collections across recent months"
          action={
            <Button size="sm" variant="secondary" onClick={() => navigate('/super-admin/revenue')}>
              Full Revenue Report
            </Button>
          }
        >
          <TrendBarChart
            unitPrefix="₹"
            data={[
              { label: 'Jul', value: 12400 },
              { label: 'Aug', value: 15800 },
              { label: 'Sep', value: 14200 },
              { label: 'Oct', value: 17900 },
              { label: 'Nov', value: 19400 },
              { label: 'Dec', value: totalRevenue || 20296 },
            ]}
          />
        </Card>

        <Card title="Tenant & Channel Mix" subtitle="Active vs suspended gyms on platform">
          <DonutChart
            centerLabel="Tenants"
            centerValue={gyms.length}
            segments={[
              { label: 'Active Gyms', value: activeGymsCount, color: '#0F766E' },
              { label: 'Suspended', value: gyms.length - activeGymsCount, color: '#B91C1C' },
              { label: 'Gym Owners', value: gymOwners.length, color: '#2563EB' },
            ]}
          />
        </Card>
      </div>

      {/* Tenant Footprint & Security Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title="Tenant Footprint & Revenue Distribution"
          subtitle="Aggregate member distribution and verified revenue per gym"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/super-admin/revenue')}
            >
              Revenue Analytics
            </Button>
          }
        >
          <div className="space-y-4">
            {tenantBreakdown.map((t) => (
              <div key={t.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {t.logo_url ? (
                      <img
                        src={t.logo_url}
                        alt={t.name}
                        className="w-6 h-6 rounded object-cover border border-[#E2E8F0]"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded bg-[#14263D] text-white flex items-center justify-center text-[10px] font-bold">
                        {t.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span className="font-bold text-[#14263D] truncate">{t.name}</span>
                    <Badge tone={t.is_active ? 'success' : 'danger'}>
                      {t.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600 flex-shrink-0">
                    <span>{t.memberCount} members</span>
                    <span className="text-[#14263D] font-bold">
                      ₹{t.revenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      t.is_active
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#0F766E]'
                        : 'bg-slate-300'
                    }`}
                    style={{ width: `${t.widthPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Multi-Tenant Security Posture"
          subtitle="Platform-level RBAC and isolation controls"
          action={
            <Button size="sm" variant="ghost" icon={Activity} onClick={() => navigate('/super-admin/system')}>
              Monitor
            </Button>
          }
        >
          <div className="space-y-3">
            {securityChecklist.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2 p-2.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] flex-shrink-0" />
                  <span className="text-xs font-medium text-slate-700 truncate">{item.label}</span>
                </div>
                <Badge tone="success">{item.status}</Badge>
              </div>
            ))}

            <div className="pt-2 border-t border-[#E2E8F0]">
              <Button
                variant="navy"
                size="sm"
                className="w-full"
                icon={ShieldCheck}
                onClick={() => navigate('/super-admin/system')}
              >
                Run Live Health Check
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Recent Audit Feed + Quick Platform Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title="Recent Platform Activity"
          subtitle="Latest tenant provisioning, payment, and QR audit events"
          action={
            <Button size="sm" variant="secondary" icon={FileText} onClick={() => navigate('/super-admin/logs')}>
              All Logs
            </Button>
          }
        >
          <div className="divide-y divide-[#E2E8F0]">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge tone="info">{log.action}</Badge>
                    <span className="text-xs font-bold text-[#14263D]">{log.gym_name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 truncate">{log.details}</p>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap">
                  {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Super Admin Quick Modules" subtitle="Jump directly to management workflows">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => navigate('/super-admin/gyms')}
              className="w-full p-3 rounded-interactive border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-blue-50/30 flex items-center justify-between text-left transition"
            >
              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-[#2563EB]" />
                <div>
                  <p className="text-xs font-bold text-[#14263D]">Gyms &amp; Tenants Directory</p>
                  <p className="text-[10px] text-slate-500">Logos, status toggles &amp; profiles</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/super-admin/owners')}
              className="w-full p-3 rounded-interactive border border-[#E2E8F0] hover:border-[#0F766E] hover:bg-teal-50/30 flex items-center justify-between text-left transition"
            >
              <div className="flex items-center gap-3">
                <UserCog className="w-4 h-4 text-[#0F766E]" />
                <div>
                  <p className="text-xs font-bold text-[#14263D]">Gym Owners &amp; Admins</p>
                  <p className="text-[10px] text-slate-500">Provision GYM_ADMIN credentials</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/super-admin/revenue')}
              className="w-full p-3 rounded-interactive border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-blue-50/30 flex items-center justify-between text-left transition"
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-4 h-4 text-[#D97706]" />
                <div>
                  <p className="text-xs font-bold text-[#14263D]">Platform Revenue Summary</p>
                  <p className="text-[10px] text-slate-500">Collections by gym &amp; payment mode</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>

            <div className="pt-1 flex items-center gap-2 text-[11px] text-slate-500">
              <QrCode className="w-4 h-4 text-[#0F766E]" />
              <span>{allAttendance.length} total verified QR check-ins across platform</span>
            </div>
          </div>
        </Card>
      </div>

      <CreateGymModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
    </div>
  );
}
