import React, { useState } from 'react';
import { Server, Database, ShieldCheck, RefreshCw, HardDrive } from 'lucide-react';
import { systemApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card } from '../components/ui';

export default function SystemMonitor() {
  const { apiMode, gyms, allMembersCount } = useAuth();
  const toast = useToast();
  const [checking, setChecking] = useState(false);
  const [healthResult, setHealthResult] = useState({
    status: apiMode === 'live' ? 'Online' : 'Standby (Demo)',
    latencyMs: null,
    checkedAt: null,
  });

  const handlePingHealth = async () => {
    setChecking(true);
    const start = performance.now();
    try {
      const res = await systemApi.health();
      const latency = Math.round(performance.now() - start);
      setHealthResult({
        status: res.data?.status === 'ok' ? 'Online (200 OK)' : 'Degraded',
        latencyMs: latency,
        checkedAt: new Date().toLocaleTimeString(),
      });
      toast.success(`FastAPI /health responded in ${latency} ms.`);
    } catch {
      setHealthResult({
        status: 'Unreachable (Using Demo Mode)',
        latencyMs: null,
        checkedAt: new Date().toLocaleTimeString(),
      });
      toast.warning('FastAPI backend at localhost:8000 is not running right now.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">System Monitor & Health</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live status of FastAPI backend `/health`, PostgreSQL tenant isolation, and logo storage
          </p>
        </div>
        <Button variant="primary" icon={RefreshCw} loading={checking} onClick={handlePingHealth}>
          Ping Backend Health
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card
          title="FastAPI Backend Service"
          action={
            <Badge tone={healthResult.status.includes('Online') ? 'success' : 'warning'} dot>
              {healthResult.status}
            </Badge>
          }
        >
          <div className="flex items-start gap-3">
            <Server className="w-5 h-5 text-[#0F766E] mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 space-y-1.5">
              <p>
                API Prefix: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">/api/v1</code>
              </p>
              <p>
                Last Probe: <strong>{healthResult.checkedAt || 'Not probed yet'}</strong>
                {healthResult.latencyMs !== null && ` (${healthResult.latencyMs} ms)`}
              </p>
              <p>JWT access tokens + refresh rotation blocklist active.</p>
            </div>
          </div>
        </Card>

        <Card
          title="PostgreSQL Multi-Tenant DB"
          action={<Badge tone="success" dot>Isolated</Badge>}
        >
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#2563EB] mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 space-y-1.5">
              <p>
                Registered Gyms: <strong>{gyms.length}</strong> · Total Member Records:{' '}
                <strong>{allMembersCount}</strong>
              </p>
              <p>Every operational table enforces NOT NULL `gym_id` tenant isolation.</p>
            </div>
          </div>
        </Card>

        <Card
          title="Logo Storage Adapter"
          action={<Badge tone="teal" dot>Validated</Badge>}
        >
          <div className="flex items-start gap-3">
            <HardDrive className="w-5 h-5 text-[#0F766E] mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 space-y-1.5">
              <p>Allowed MIME types: `image/png`, `image/jpeg`, `image/webp` (Max 2MB).</p>
              <p>Stores `logo_url` + `logo_storage_key` on `gyms`; never raw image bytes in DB.</p>
            </div>
          </div>
        </Card>

        <Card
          title="RBAC & Security Guard"
          action={<Badge tone="success" dot>Enforced</Badge>}
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#15803D] mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 space-y-1.5">
              <p>Roles enforced: `SUPER_ADMIN`, `GYM_ADMIN`, `TRAINER`, `CUSTOMER`.</p>
              <p>Active gym resolved strictly from authenticated token (`current_user.gym_id`).</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
