import React, { useMemo, useState } from 'react';
import { Download, Search, Eye, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input, Modal, Select, Table } from '../components/ui';

export default function AuditLogsView() {
  const { auditLogs, searchQuery } = useAuth();
  const toast = useToast();

  const [localSearch, setLocalSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState(null);

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const uniqueActions = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.action))),
    [auditLogs]
  );

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
      const matchesQuery =
        !combinedQuery ||
        log.actor_email?.toLowerCase().includes(combinedQuery) ||
        log.action?.toLowerCase().includes(combinedQuery) ||
        log.gym_name?.toLowerCase().includes(combinedQuery) ||
        log.details?.toLowerCase().includes(combinedQuery);
      return matchesAction && matchesQuery;
    });
  }, [auditLogs, actionFilter, combinedQuery]);

  const handleExportCsv = () => {
    const header = 'ID,Timestamp,Actor,Role,Action,Tenant,Status,Details\n';
    const rows = filteredLogs
      .map(
        (l) =>
          `"${l.id}","${l.created_at}","${l.actor_email}","${l.actor_role}","${l.action}","${l.gym_name}","${l.status}","${(l.details || '').replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jovix-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredLogs.length} audit log records.`);
  };

  const columns = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (l) => (
        <span className="text-slate-500 whitespace-nowrap">
          {new Date(l.created_at).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'actor_email',
      header: 'Actor / Role',
      render: (l) => (
        <div>
          <p className="font-bold text-[#14263D]">{l.actor_email}</p>
          <p className="text-[10px] text-slate-500">{l.actor_role}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (l) => <Badge tone="info">{l.action}</Badge>,
    },
    {
      key: 'gym_name',
      header: 'Tenant Gym',
      render: (l) => <span className="font-medium text-slate-700">{l.gym_name}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (l) => <Badge tone="success">{l.status}</Badge>,
    },
    {
      key: 'inspect',
      header: '',
      align: 'right',
      render: (l) => (
        <Button size="sm" variant="ghost" icon={Eye} onClick={() => setSelectedLog(l)} />
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">Security & Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable audit trail of tenant onboarding, payments, QR scans, and admin operations
          </p>
        </div>
        <Button variant="secondary" icon={Download} onClick={handleExportCsv}>
          Export CSV
        </Button>
      </div>

      <Card
        title="Audit Trail"
        subtitle={`Showing ${filteredLogs.length} events`}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <Input
                icon={Search}
                placeholder="Search logs..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Actions' },
                  ...uniqueActions.map((a) => ({ value: a, label: a })),
                ]}
              />
            </div>
          </div>
        }
      >
        <Table columns={columns} data={filteredLogs} />
      </Card>

      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event · ${selectedLog?.id || ''}`}
        icon={FileText}
        size="sm"
      >
        {selectedLog && (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <p>
                <strong>Action:</strong> {selectedLog.action}
              </p>
              <p>
                <strong>Actor:</strong> {selectedLog.actor_email} ({selectedLog.actor_role})
              </p>
              <p>
                <strong>Tenant:</strong> {selectedLog.gym_name}
              </p>
              <p>
                <strong>Details:</strong> {selectedLog.details}
              </p>
            </div>
            <Button variant="primary" className="w-full" onClick={() => setSelectedLog(null)}>
              Done
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
