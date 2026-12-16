import React, { useMemo, useState } from 'react';
import { UserCog, Plus, Search, Power, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input, KpiCard, Modal, Select, Table } from '../components/ui';

export default function SuperAdminOwnersPage() {
  const { gyms, gymOwners, searchQuery, provisionGymOwner, toggleOwnerStatus } = useAuth();
  const toast = useToast();

  const [localSearch, setLocalSearch] = useState('');
  const [gymFilter, setGymFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    gym_id: gyms[0] ? String(gyms[0].id) : '',
    full_name: '',
    email: '',
    phone: '',
    password: '',
  });

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredOwners = useMemo(() => {
    return gymOwners.filter((owner) => {
      const gym = gyms.find((g) => g.id === owner.gym_id);
      const matchesGym = gymFilter === 'ALL' || String(owner.gym_id) === gymFilter;
      const matchesQuery =
        !combinedQuery ||
        owner.full_name?.toLowerCase().includes(combinedQuery) ||
        owner.email?.toLowerCase().includes(combinedQuery) ||
        gym?.name?.toLowerCase().includes(combinedQuery);
      return matchesGym && matchesQuery;
    });
  }, [gymOwners, gyms, gymFilter, combinedQuery]);

  const handleCreateOwner = async (e) => {
    e.preventDefault();
    if (!form.gym_id || !form.full_name.trim() || !form.email.trim()) return;
    if ((form.password || '').length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await provisionGymOwner(form);
      toast.success(`Provisioned GYM_ADMIN account for ${created.email}.`, 'Owner Created');
      setForm({
        gym_id: gyms[0] ? String(gyms[0].id) : '',
        full_name: '',
        email: '',
        phone: '',
        password: '',
      });
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not create owner account.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'full_name',
      header: 'Gym Owner',
      render: (o) => (
        <div>
          <p className="font-bold text-[#14263D]">{o.full_name}</p>
          <p className="text-[11px] text-slate-500">{o.email}</p>
        </div>
      ),
    },
    {
      key: 'gym_id',
      header: 'Assigned Tenant Gym',
      render: (o) => {
        const gym = gyms.find((g) => g.id === o.gym_id);
        return (
          <div className="flex items-center gap-2">
            {gym?.logo_url ? (
              <img
                src={gym.logo_url}
                alt={gym.name}
                className="w-6 h-6 rounded object-cover border border-[#E2E8F0]"
              />
            ) : (
              <div className="w-6 h-6 rounded bg-[#14263D] text-white flex items-center justify-center text-[10px] font-bold">
                {(gym?.name || 'GY').slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="font-semibold text-slate-700">{gym?.name || `Gym #${o.gym_id}`}</span>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (o) => <span className="text-slate-600">{o.phone || '—'}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (o) => <Badge tone="teal">{o.role}</Badge>,
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (o) => (
        <Badge tone={o.is_active ? 'success' : 'danger'} dot>
          {o.is_active ? 'Active' : 'Suspended'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (o) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            icon={KeyRound}
            onClick={() =>
              toast.info(`Password reset notification dispatched to ${o.email}.`, 'Reset Link Queued')
            }
          >
            Reset
          </Button>
          <Button
            size="sm"
            variant={o.is_active ? 'dangerOutline' : 'teal'}
            icon={Power}
            onClick={() => {
              toggleOwnerStatus(o.id);
              toast.info(`${o.full_name} is now ${!o.is_active ? 'Active' : 'Suspended'}.`);
            }}
          />
        </div>
      ),
    },
  ];

  const activeOwners = gymOwners.filter((o) => o.is_active).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">Gym Owners &amp; Admins</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Provision and manage initial `GYM_ADMIN` accounts via `POST /api/v1/gyms/{'{gym_id}'}/admins`
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setIsModalOpen(true)}>
          Provision Gym Owner
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          label="Total Owners"
          value={gymOwners.length}
          trend="Across all tenants"
          trendTone="neutral"
          icon={UserCog}
          accent="blue"
        />
        <KpiCard
          label="Active Admins"
          value={activeOwners}
          trend={`${gymOwners.length - activeOwners} suspended`}
          trendTone="success"
          icon={ShieldCheck}
          accent="teal"
        />
        <KpiCard
          label="Gyms Covered"
          value={new Set(gymOwners.map((o) => o.gym_id)).size}
          trend={`of ${gyms.length} gyms`}
          trendTone="success"
          icon={KeyRound}
          accent="navy"
        />
      </div>

      <Card
        title="Provisioned Gym Admins"
        subtitle={`Showing ${filteredOwners.length} owner accounts`}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <Input
                icon={Search}
                placeholder="Search owners..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                value={gymFilter}
                onChange={(e) => setGymFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Gyms' },
                  ...gyms.map((g) => ({ value: String(g.id), label: g.name })),
                ]}
              />
            </div>
          </div>
        }
      >
        <Table columns={columns} data={filteredOwners} />
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Provision Gym Owner (GYM_ADMIN)"
        subtitle="Assigns a new owner account scoped strictly to the selected gym"
        icon={UserCog}
      >
        <form onSubmit={handleCreateOwner} className="space-y-4">
          <Select
            label="Target Gym Tenant"
            value={form.gym_id}
            onChange={(e) => setForm((p) => ({ ...p, gym_id: e.target.value }))}
            options={gyms.map((g) => ({ value: String(g.id), label: g.name }))}
          />
          <Input
            label="Owner Full Name"
            required
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            placeholder="e.g. Kiran Mohapatra"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Owner Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="owner@gym.com"
            />
            <Input
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 00000"
            />
          </div>
          <Input
            label="Initial Password"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder="Minimum 8 characters"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Create Owner Account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
