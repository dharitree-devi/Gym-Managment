import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Dumbbell,
  QrCode,
  IndianRupee,
  Plus,
  Search,
  Edit3,
  Power,
  UserPlus,
  CalendarClock,
  CreditCard,
  Image as ImageIcon,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input, KpiCard, Modal, Select, Table } from '../components/ui';

const WEEKLY_ATTENDANCE = [
  { day: 'Mon', count: 68 },
  { day: 'Tue', count: 84 },
  { day: 'Wed', count: 76 },
  { day: 'Thu', count: 92 },
  { day: 'Fri', count: 88 },
  { day: 'Sat', count: 96 },
  { day: 'Sun', count: 54 },
];

export default function GymAdminDashboard({ membersOnly = false }) {
  const {
    activeGym,
    members,
    trainers,
    plans,
    payments,
    attendance,
    searchQuery,
    addMember,
    updateMember,
  } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planFilter, setPlanFilter] = useState('ALL');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    membership_plan: plans[0]?.name || 'Standard Fitness Tier',
    trainer_id: '',
    membership_start: new Date().toISOString().slice(0, 10),
  });

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && m.is_active) ||
        (statusFilter === 'INACTIVE' && !m.is_active);
      const matchesPlan = planFilter === 'ALL' || m.membership_plan === planFilter;
      const matchesQuery =
        !combinedQuery ||
        m.full_name?.toLowerCase().includes(combinedQuery) ||
        m.member_code?.toLowerCase().includes(combinedQuery) ||
        m.email?.toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesPlan && matchesQuery;
    });
  }, [members, statusFilter, planFilter, combinedQuery]);

  const activeMembersCount = members.filter((m) => m.is_active).length;
  const activeTrainersCount = trainers.filter((t) => t.is_active).length;
  const totalRevenue = payments
    .filter((p) => p.status === 'PAID' || p.status === 'SUCCESS')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const attentionNeeded = useMemo(
    () => members.filter((m) => !m.is_active || !m.trainer_id),
    [members]
  );

  const openAddModal = () => {
    setEditingMember(null);
    setForm({
      full_name: '',
      email: '',
      phone: '',
      membership_plan: plans[0]?.name || 'Standard Fitness Tier',
      trainer_id: '',
      membership_start: new Date().toISOString().slice(0, 10),
    });
    setIsAddOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setForm({
      full_name: member.full_name || '',
      email: member.email || '',
      phone: member.phone || '',
      membership_plan: member.membership_plan || plans[0]?.name || 'Standard Fitness Tier',
      trainer_id: member.trainer_id ? String(member.trainer_id) : '',
      membership_start: member.membership_start || new Date().toISOString().slice(0, 10),
    });
    setIsAddOpen(true);
  };

  const computeEndDate = (startDateStr, planName) => {
    const matched = plans.find((p) => p.name === planName);
    const days = matched?.duration_days || 30;
    const d = new Date(startDateStr || Date.now());
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) return;

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim() || `${form.full_name.toLowerCase().replace(/\s+/g, '.')}@gym.com`,
      phone: form.phone.trim() || '+91 98765 00000',
      membership_plan: form.membership_plan,
      membership_start: form.membership_start,
      membership_end: computeEndDate(form.membership_start, form.membership_plan),
      trainer_id: form.trainer_id ? Number(form.trainer_id) : null,
    };

    try {
      if (editingMember) {
        await updateMember(editingMember.id, payload);
        toast.success(`Updated member profile for ${payload.full_name}.`);
      } else {
        await addMember(payload);
        toast.success(`${payload.full_name} added to ${activeGym?.name || 'your gym'}.`);
      }
      setIsAddOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save member.');
    }
  };

  const handleToggleMemberStatus = async (member) => {
    try {
      await updateMember(member.id, { is_active: !member.is_active });
      toast.info(
        `${member.full_name} marked ${!member.is_active ? 'Active' : 'Inactive'}.`,
        'Membership Updated'
      );
    } catch (err) {
      toast.error(err.message || 'Could not update member status.');
    }
  };

  const getTrainerName = (trainerId) => {
    if (!trainerId) return null;
    return trainers.find((t) => t.id === trainerId)?.full_name || `Trainer #${trainerId}`;
  };

  const columns = [
    {
      key: 'full_name',
      header: 'Member',
      render: (m) => (
        <div>
          <p className="font-bold text-[#14263D]">{m.full_name}</p>
          <p className="text-[11px] text-slate-500">
            {m.member_code} · {m.email}
          </p>
        </div>
      ),
    },
    {
      key: 'membership_plan',
      header: 'Plan',
      render: (m) => <Badge tone="info">{m.membership_plan}</Badge>,
    },
    {
      key: 'trainer_id',
      header: 'Assigned Trainer',
      render: (m) => {
        const tName = getTrainerName(m.trainer_id);
        return tName ? (
          <span className="text-xs font-medium text-slate-700">{tName}</span>
        ) : (
          <span className="text-[11px] text-slate-400 italic">Optional (Unassigned)</span>
        );
      },
    },
    {
      key: 'membership_end',
      header: 'Validity',
      render: (m) => (
        <span className="text-xs text-slate-600">
          {m.membership_start} → <strong className="text-[#14263D]">{m.membership_end || '—'}</strong>
        </span>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (m) => (
        <Badge tone={m.is_active ? 'success' : 'danger'} dot>
          {m.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (m) => (
        <div className="inline-flex items-center gap-1.5">
          <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openEditModal(m)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant={m.is_active ? 'dangerOutline' : 'teal'}
            icon={Power}
            onClick={() => handleToggleMemberStatus(m)}
            title={m.is_active ? 'Deactivate member' : 'Activate member'}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header — strictly displays authenticated tenant gym */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {activeGym?.logo_url ? (
            <img
              src={activeGym.logo_url}
              alt={activeGym.name}
              className="w-12 h-12 rounded-card object-cover border border-[#E2E8F0] bg-white shadow-xs"
            />
          ) : (
            <div className="w-12 h-12 rounded-card bg-[#14263D] text-white flex items-center justify-center font-bold text-sm shadow-xs">
              {(activeGym?.name || 'JG').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-[#14263D]">
                {membersOnly ? 'Members Directory' : activeGym?.name || 'Gym Dashboard'}
              </h1>
              <Badge tone="teal" dot>
                Tenant Isolated
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeGym?.address || 'Manage your gym members, trainers, memberships, and check-ins'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!membersOnly && (
            <>
              <Button variant="secondary" icon={ImageIcon} onClick={() => navigate('/gym-admin/settings')}>
                Gym Logo
              </Button>
              <Button variant="secondary" icon={QrCode} onClick={() => navigate('/gym-admin/attendance')}>
                Show QR Pass
              </Button>
              <Button variant="primary" icon={CreditCard} onClick={() => navigate('/gym-admin/plans')}>
                Record Payment
              </Button>
            </>
          )}
          <Button variant="teal" icon={Plus} onClick={openAddModal}>
            Add Member
          </Button>
        </div>
      </div>

      {!membersOnly && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <KpiCard
              label="Active Members"
              value={activeMembersCount}
              trend={`${members.length} total`}
              trendTone="success"
              icon={Users}
              accent="blue"
              onClick={() => navigate('/gym-admin/members')}
            />
            <KpiCard
              label="Active Trainers"
              value={activeTrainersCount}
              trend="Assign optional"
              trendTone="neutral"
              icon={Dumbbell}
              accent="teal"
              onClick={() => navigate('/gym-admin/trainers')}
            />
            <KpiCard
              label="QR Check-ins"
              value={attendance.length}
              trend="Verified tokens"
              trendTone="success"
              icon={QrCode}
              accent="navy"
              onClick={() => navigate('/gym-admin/attendance')}
            />
            <KpiCard
              label="Total Revenue"
              value={`₹${totalRevenue.toLocaleString('en-IN')}`}
              trend={`${payments.length} txns`}
              trendTone="success"
              icon={IndianRupee}
              accent="warning"
              onClick={() => navigate('/gym-admin/plans')}
            />
          </div>

          {/* Analytics + Watchlist Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card
              className="lg:col-span-2"
              title="Weekly QR Check-in Activity"
              subtitle="Daily member attendance pulse in your gym timezone"
              action={
                <Button size="sm" variant="secondary" onClick={() => navigate('/gym-admin/attendance')}>
                  Open Attendance
                </Button>
              }
            >
              <div className="h-44 flex items-end justify-between gap-3 pt-4">
                {WEEKLY_ATTENDANCE.map((item) => (
                  <div key={item.day} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-[11px] font-bold text-[#14263D]">{item.count}</span>
                    <div className="w-full max-w-[40px] bg-slate-100 rounded-t-md h-28 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-[#14263D] via-[#2563EB] to-[#0F766E] rounded-t-md transition-all"
                        style={{ height: `${item.count}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">{item.day}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card
              title="Member Attention & Quick Actions"
              subtitle={`${attentionNeeded.length} members inactive or unassigned`}
            >
              <div className="space-y-3">
                {attentionNeeded.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    All members are active and assigned.
                  </p>
                ) : (
                  attentionNeeded.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#14263D] truncate">{item.full_name}</p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-[#D97706] flex-shrink-0" />
                          <span>{!item.is_active ? 'Inactive membership' : 'No trainer assigned'}</span>
                        </p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => openEditModal(item)}>
                        Manage
                      </Button>
                    </div>
                  ))
                )}

                <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={UserPlus}
                    onClick={() => navigate('/gym-admin/trainers')}
                  >
                    Trainers
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={CalendarClock}
                    onClick={() => navigate('/gym-admin/plans')}
                  >
                    Plans
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      {/* Members Directory Table */}
      <Card
        title="Gym Members Directory"
        subtitle={`Showing ${filteredMembers.length} of ${members.length} members in ${activeGym?.name || 'this gym'}`}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-44">
              <Input
                icon={Search}
                placeholder="Search members..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="w-36">
              <Select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Plans' },
                  ...plans.map((p) => ({ value: p.name, label: p.name })),
                ]}
              />
            </div>
            <div className="w-32">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Status' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'INACTIVE', label: 'Inactive' },
                ]}
              />
            </div>
          </div>
        }
      >
        <Table
          columns={columns}
          data={filteredMembers}
          emptyTitle="No members found"
          emptyDescription="Adjust your search/filters or add a new member to this gym."
          emptyActionLabel="Add Member"
          onEmptyAction={openAddModal}
        />
      </Card>

      {/* Add / Edit Member Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title={editingMember ? `Edit ${editingMember.full_name}` : 'Add New Gym Member'}
        subtitle="Creates a tenant-scoped CUSTOMER member record"
        icon={UserPlus}
      >
        <form onSubmit={handleSaveMember} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            placeholder="e.g. Rohan Verma"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="rohan@example.com"
            />
            <Input
              label="Phone Number"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 43210"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Membership Plan"
              value={form.membership_plan}
              onChange={(e) => setForm((p) => ({ ...p, membership_plan: e.target.value }))}
              options={plans.map((p) => ({
                value: p.name,
                label: `${p.name} (₹${p.price})`,
              }))}
            />
            <Input
              label="Start Date"
              type="date"
              value={form.membership_start}
              onChange={(e) => setForm((p) => ({ ...p, membership_start: e.target.value }))}
            />
          </div>
          <Select
            label="Assign Trainer (Optional)"
            value={form.trainer_id}
            onChange={(e) => setForm((p) => ({ ...p, trainer_id: e.target.value }))}
            options={[
              { value: '', label: 'No trainer assigned (Optional)' },
              ...trainers
                .filter((t) => t.is_active)
                .map((t) => ({
                  value: String(t.id),
                  label: `${t.full_name} (${t.specialization || 'General'})`,
                })),
            ]}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingMember ? 'Update Member' : 'Create Member'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
