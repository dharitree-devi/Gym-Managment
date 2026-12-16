import React, { useMemo, useState } from 'react';
import { Dumbbell, Plus, Search, Edit3, Power, Users, Link2, LayoutGrid, List } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, HeroBanner, Input, KpiCard, Modal, Select, Table } from '../components/ui';

export default function TrainersPage() {
  const { trainers, members, searchQuery, addTrainer, updateTrainer, assignTrainerToMember } = useAuth();
  const toast = useToast();

  const [viewMode, setViewMode] = useState('cards');
  const [localSearch, setLocalSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState(null);
  const [assignModalTrainer, setAssignModalTrainer] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    specialization: '',
    experience_years: '3',
  });

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredTrainers = useMemo(() => {
    return trainers.filter(
      (t) =>
        !combinedQuery ||
        t.full_name?.toLowerCase().includes(combinedQuery) ||
        t.specialization?.toLowerCase().includes(combinedQuery) ||
        t.email?.toLowerCase().includes(combinedQuery)
    );
  }, [trainers, combinedQuery]);

  const openAdd = () => {
    setEditingTrainer(null);
    setForm({ full_name: '', email: '', phone: '', specialization: '', experience_years: '3' });
    setModalOpen(true);
  };

  const openEdit = (trainer) => {
    setEditingTrainer(trainer);
    setForm({
      full_name: trainer.full_name || '',
      email: trainer.email || '',
      phone: trainer.phone || '',
      specialization: trainer.specialization || '',
      experience_years: String(trainer.experience_years ?? 0),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) return;
    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim() || `${form.full_name.toLowerCase().replace(/\s+/g, '.')}@gym.com`,
      phone: form.phone.trim() || '+91 98765 00000',
      specialization: form.specialization.trim() || 'General Fitness',
      experience_years: Number(form.experience_years) || 0,
    };

    try {
      if (editingTrainer) {
        await updateTrainer(editingTrainer.id, payload);
        toast.success(`Updated trainer ${payload.full_name}.`);
      } else {
        await addTrainer(payload);
        toast.success(`Onboarded trainer ${payload.full_name}.`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save trainer.');
    }
  };

  const handleToggle = async (trainer) => {
    try {
      await updateTrainer(trainer.id, { is_active: !trainer.is_active });
      toast.info(`${trainer.full_name} is now ${!trainer.is_active ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      toast.error(err.message || 'Could not update trainer status.');
    }
  };

  const handleAssignMember = async (e) => {
    e.preventDefault();
    if (!assignModalTrainer || !selectedMemberId) return;
    const member = members.find((m) => String(m.id) === String(selectedMemberId));
    if (!member) return;
    try {
      await assignTrainerToMember(member.id, assignModalTrainer.id);
      toast.success(`Assigned ${member.full_name} to ${assignModalTrainer.full_name}.`);
      setAssignModalTrainer(null);
      setSelectedMemberId('');
    } catch (err) {
      toast.error(err.message || 'Assignment failed.');
    }
  };

  const columns = [
    {
      key: 'full_name',
      header: 'Trainer',
      render: (t, idx) => (
        <div className="flex items-center gap-3">
          {idx === 0 ? (
            <img
              src="/images/trainer-coach.jpg"
              alt={t.full_name}
              className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0] flex-shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#14263D] to-[#0F766E] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
              {t.full_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-bold text-[#14263D]">{t.full_name}</p>
            <p className="text-[11px] text-slate-500">{t.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'specialization',
      header: 'Specialization',
      render: (t) => <Badge tone="teal">{t.specialization || 'General Fitness'}</Badge>,
    },
    {
      key: 'experience_years',
      header: 'Experience',
      render: (t) => <span className="font-semibold text-slate-700">{t.experience_years ?? 0} yrs</span>,
    },
    {
      key: 'assigned',
      header: 'Assigned Members',
      render: (t) => {
        const count = members.filter((m) => m.trainer_id === t.id).length;
        return <span className="font-bold text-[#14263D]">{count}</span>;
      },
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (t) => (
        <Badge tone={t.is_active ? 'success' : 'danger'} dot>
          {t.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            icon={Link2}
            onClick={() => {
              setAssignModalTrainer(t);
              setSelectedMemberId(members[0] ? String(members[0].id) : '');
            }}
          >
            Assign
          </Button>
          <Button size="sm" variant="ghost" icon={Edit3} onClick={() => openEdit(t)} />
          <Button
            size="sm"
            variant={t.is_active ? 'dangerOutline' : 'teal'}
            icon={Power}
            onClick={() => handleToggle(t)}
          />
        </div>
      ),
    },
  ];

  const assignedCount = members.filter((m) => Boolean(m.trainer_id)).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <HeroBanner
        compact
        imageSrc="/images/trainer-coach.jpg"
        imageAlt="Gym Coaches and Trainers"
        badge={<Badge tone="teal" dot>Coaching Team</Badge>}
        title="Trainers & Coaches"
        subtitle="Manage gym trainers, specializations, and optional customer-to-trainer assignments."
        actions={
          <Button variant="teal" icon={Plus} onClick={openAdd}>
            Add Trainer
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <KpiCard
          label="Total Trainers"
          value={trainers.length}
          trend={`${trainers.filter((t) => t.is_active).length} Active`}
          icon={Dumbbell}
          accent="teal"
        />
        <KpiCard
          label="Assigned Members"
          value={assignedCount}
          trend={`${members.length - assignedCount} unassigned`}
          trendTone="neutral"
          icon={Users}
          accent="blue"
        />
        <KpiCard
          label="Assignment Rule"
          value="Optional"
          trend="Unassigned use allowed"
          trendTone="success"
          icon={Link2}
          accent="navy"
        />
      </div>

      <Card
        title="Trainer Roster"
        subtitle="Only members within your authenticated gym can be assigned"
        noPadding={viewMode === 'table'}
        action={
          <div className="flex items-center gap-2">
            <div className="w-52">
              <Input
                icon={Search}
                placeholder="Search trainers..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <div className="inline-flex rounded-interactive border border-[#E2E8F0] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded text-xs ${
                  viewMode === 'cards' ? 'bg-[#14263D] text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Coach cards view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded text-xs ${
                  viewMode === 'table' ? 'bg-[#14263D] text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Table view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        }
      >
        {viewMode === 'table' ? (
          <Table
            columns={columns}
            data={filteredTrainers}
            emptyTitle="No trainers yet"
            emptyDescription="Add your first trainer to manage workout and diet plans."
            emptyActionLabel="Add Trainer"
            onEmptyAction={openAdd}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTrainers.map((t, idx) => {
              const assignedMembers = members.filter((m) => m.trainer_id === t.id);
              return (
                <div
                  key={t.id}
                  className="bg-[#F8FAFC] rounded-card border border-[#E2E8F0] overflow-hidden flex flex-col justify-between hover:shadow-md transition"
                >
                  <div className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {idx === 0 ? (
                          <img
                            src="/images/trainer-coach.jpg"
                            alt={t.full_name}
                            className="w-14 h-14 rounded-card object-cover border-2 border-white shadow-sm flex-shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-card bg-gradient-to-br from-[#14263D] to-[#0F766E] text-white flex items-center justify-center font-extrabold text-base shadow-sm flex-shrink-0">
                            {t.full_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-[#14263D] truncate">{t.full_name}</h4>
                          <p className="text-[11px] text-slate-500 truncate">{t.email}</p>
                          <div className="mt-1.5">
                            <Badge tone="teal">{t.specialization || 'General Fitness'}</Badge>
                          </div>
                        </div>
                      </div>
                      <Badge tone={t.is_active ? 'success' : 'danger'} dot>
                        {t.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#E2E8F0] text-xs">
                      <div className="bg-white p-2.5 rounded-interactive border border-[#E2E8F0]">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Experience</p>
                        <p className="font-extrabold text-[#14263D] mt-0.5">{t.experience_years ?? 0} Years</p>
                      </div>
                      <div className="bg-white p-2.5 rounded-interactive border border-[#E2E8F0]">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Assigned</p>
                        <p className="font-extrabold text-[#0F766E] mt-0.5">{assignedMembers.length} Members</p>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-white border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={Link2}
                      onClick={() => {
                        setAssignModalTrainer(t);
                        setSelectedMemberId(members[0] ? String(members[0].id) : '');
                      }}
                    >
                      Assign Member
                    </Button>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="ghost" icon={Edit3} onClick={() => openEdit(t)} />
                      <Button
                        size="sm"
                        variant={t.is_active ? 'dangerOutline' : 'teal'}
                        icon={Power}
                        onClick={() => handleToggle(t)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Add/Edit Trainer Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTrainer ? `Edit ${editingTrainer.full_name}` : 'Onboard New Trainer'}
        icon={Dumbbell}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
            placeholder="Coach Vikram Singh"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="coach@gym.com"
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 00000"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Specialization"
              value={form.specialization}
              onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
              placeholder="Strength & Conditioning"
            />
            <Input
              label="Experience (Years)"
              type="number"
              min="0"
              max="60"
              value={form.experience_years}
              onChange={(e) => setForm((p) => ({ ...p, experience_years: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal">
              {editingTrainer ? 'Update Trainer' : 'Create Trainer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Member to Trainer Modal */}
      <Modal
        isOpen={Boolean(assignModalTrainer)}
        onClose={() => setAssignModalTrainer(null)}
        title={`Assign Member to ${assignModalTrainer?.full_name || ''}`}
        icon={Link2}
        size="sm"
      >
        <form onSubmit={handleAssignMember} className="space-y-4">
          <Select
            label="Select Gym Member"
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            options={members.map((m) => ({
              value: String(m.id),
              label: `${m.full_name} (${m.member_code})`,
            }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAssignModalTrainer(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm Assignment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
