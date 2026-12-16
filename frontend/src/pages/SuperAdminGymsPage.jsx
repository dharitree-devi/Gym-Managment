import React, { useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit3,
  Power,
  Eye,
  Upload,
  LayoutGrid,
  List,
  MapPin,
  Mail,
  Phone,
  Users,
} from 'lucide-react';
import { useAuth, validateLogoFile } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, HeroBanner, Input, Modal, Select, Table } from '../components/ui';
import CreateGymModal from '../components/CreateGymModal';

const GYM_COVER_IMAGES = [
  '/images/gym-hero-banner.jpg',
  '/images/fitness-studio.jpg',
  '/images/gym-reception.jpg',
];

export default function SuperAdminGymsPage() {
  const { gyms, gymOwners, members, searchQuery, updateGym, uploadGymLogo } = useAuth();
  const toast = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewMode, setViewMode] = useState('table');
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [logoFilter, setLogoFilter] = useState('ALL');
  const [inspectGym, setInspectGym] = useState(null);
  const [editGym, setEditGym] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    address: '',
    contact_email: '',
    contact_phone: '',
    timezone: 'Asia/Kolkata',
  });

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredGyms = useMemo(() => {
    return gyms.filter((gym) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && gym.is_active) ||
        (statusFilter === 'INACTIVE' && !gym.is_active);
      const matchesLogo =
        logoFilter === 'ALL' ||
        (logoFilter === 'HAS_LOGO' && Boolean(gym.logo_url)) ||
        (logoFilter === 'NO_LOGO' && !gym.logo_url);
      const matchesQuery =
        !combinedQuery ||
        gym.name?.toLowerCase().includes(combinedQuery) ||
        gym.slug?.toLowerCase().includes(combinedQuery) ||
        gym.address?.toLowerCase().includes(combinedQuery) ||
        gym.contact_email?.toLowerCase().includes(combinedQuery) ||
        gym.owner_name?.toLowerCase().includes(combinedQuery);
      return matchesStatus && matchesLogo && matchesQuery;
    });
  }, [gyms, statusFilter, logoFilter, combinedQuery]);

  const openEditModal = (gym) => {
    setEditGym(gym);
    setEditForm({
      name: gym.name || '',
      address: gym.address || '',
      contact_email: gym.contact_email || '',
      contact_phone: gym.contact_phone || '',
      timezone: gym.timezone || 'Asia/Kolkata',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editGym) return;
    try {
      await updateGym(editGym.id, editForm);
      toast.success(`Updated tenant profile for ${editForm.name}.`);
      setEditGym(null);
    } catch (err) {
      toast.error(err.message || 'Could not update gym.');
    }
  };

  const handleToggleStatus = async (gym) => {
    const nextState = !gym.is_active;
    await updateGym(gym.id, { is_active: nextState });
    toast.info(`${gym.name} is now ${nextState ? 'Active' : 'Suspended'}.`, 'Tenant Status');
  };

  const handleLogoUpload = async (gym, file) => {
    const err = validateLogoFile(file);
    if (err) {
      toast.error(err, 'Invalid Logo');
      return;
    }
    try {
      await uploadGymLogo(gym.id, file);
      toast.success(`Updated logo for ${gym.name}.`);
    } catch (uploadErr) {
      toast.error(uploadErr.message || 'Logo upload failed.');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Gym Tenant & Slug',
      render: (gym) => (
        <div className="flex items-center gap-3">
          {gym.logo_url ? (
            <img
              src={gym.logo_url}
              alt={gym.name}
              className="w-10 h-10 rounded-interactive object-cover border border-[#E2E8F0] flex-shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-interactive bg-[#14263D] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
              {gym.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-bold text-[#14263D]">{gym.name}</p>
            <p className="text-[11px] font-mono text-slate-400">
              #{gym.id} · {gym.slug || 'tenant'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'address',
      header: 'Location & Contact',
      render: (gym) => (
        <div>
          <p className="text-xs text-slate-700">{gym.address || 'No address'}</p>
          <p className="text-[11px] text-slate-500">
            {gym.contact_email || '—'} · {gym.contact_phone || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'owners',
      header: 'Owners / Members',
      render: (gym) => {
        const ownerCount = gymOwners.filter((o) => o.gym_id === gym.id).length;
        const memberCount = members.filter((m) => m.gym_id === gym.id).length;
        return (
          <div className="text-xs">
            <span className="font-bold text-[#14263D]">{ownerCount}</span> owners ·{' '}
            <span className="font-bold text-[#0F766E]">{memberCount}</span> members
          </div>
        );
      },
    },
    {
      key: 'logo_status',
      header: 'Logo Branding',
      render: (gym) => (
        <Badge tone={gym.logo_url ? 'teal' : 'neutral'}>
          {gym.logo_url ? 'Uploaded' : 'Default Initials'}
        </Badge>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (gym) => (
        <Badge tone={gym.is_active ? 'success' : 'danger'} dot>
          {gym.is_active ? 'Active' : 'Suspended'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Manage',
      align: 'right',
      render: (gym) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button size="sm" variant="secondary" icon={Eye} onClick={() => setInspectGym(gym)}>
            Inspect
          </Button>
          <Button size="sm" variant="ghost" icon={Edit3} onClick={() => openEditModal(gym)} title="Edit gym" />
          <label
            className="inline-flex items-center justify-center p-1.5 rounded-interactive text-slate-600 hover:bg-slate-100 cursor-pointer transition"
            title="Upload / Replace Logo"
          >
            <Upload className="w-4 h-4" />
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleLogoUpload(gym, e.target.files[0]);
              }}
            />
          </label>
          <Button
            size="sm"
            variant={gym.is_active ? 'dangerOutline' : 'teal'}
            icon={Power}
            onClick={() => handleToggleStatus(gym)}
            title={gym.is_active ? 'Suspend gym' : 'Activate gym'}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <HeroBanner
        compact
        imageSrc="/images/gym-reception.jpg"
        imageAlt="Gym Tenants Directory"
        badge={<Badge tone="info" dot>Tenant Lifecycle</Badge>}
        title="Gyms & Tenants Directory"
        subtitle="Onboard gyms, upload tenant logos, edit contact profiles, and control tenant activation."
        actions={
          <>
            <div className="inline-flex rounded-interactive border border-white/20 bg-white/10 p-0.5 backdrop-blur-xs">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded text-xs transition ${
                  viewMode === 'table' ? 'bg-white text-[#14263D]' : 'text-slate-200 hover:text-white'
                }`}
                title="Table view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded text-xs transition ${
                  viewMode === 'cards' ? 'bg-white text-[#14263D]' : 'text-slate-200 hover:text-white'
                }`}
                title="Card grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
            <Button variant="primary" icon={Plus} onClick={() => setIsCreateOpen(true)}>
              Create Gym &amp; Owner
            </Button>
          </>
        }
      />

      {/* Filters Toolbar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            icon={Search}
            placeholder="Search by gym name, slug, location, owner..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Tenant Statuses' },
              { value: 'ACTIVE', label: 'Active Tenants' },
              { value: 'INACTIVE', label: 'Suspended Tenants' },
            ]}
          />
          <Select
            value={logoFilter}
            onChange={(e) => setLogoFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Logo States' },
              { value: 'HAS_LOGO', label: 'Custom Logo Uploaded' },
              { value: 'NO_LOGO', label: 'Missing Custom Logo' },
            ]}
          />
        </div>
      </Card>

      {viewMode === 'table' ? (
        <Card
          title="Tenant Registry"
          subtitle={`Showing ${filteredGyms.length} of ${gyms.length} gyms`}
          noPadding
        >
          <Table
            columns={columns}
            data={filteredGyms}
            emptyTitle="No gyms match your filters"
            emptyDescription="Adjust your filter options or onboard a new gym tenant."
            emptyActionLabel="Create Gym"
            onEmptyAction={() => setIsCreateOpen(true)}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGyms.map((gym, idx) => {
            const memberCount = members.filter((m) => m.gym_id === gym.id).length;
            const coverImg = GYM_COVER_IMAGES[idx % GYM_COVER_IMAGES.length];
            return (
              <div
                key={gym.id}
                className="bg-white rounded-card border border-[#E2E8F0] shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-28 bg-[#14263D] overflow-hidden">
                    <img
                      src={coverImg}
                      alt={gym.name}
                      className="w-full h-full object-cover opacity-75"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#14263D]/90 via-[#14263D]/30 to-transparent" />
                    <div className="absolute top-3 right-3">
                      <Badge tone={gym.is_active ? 'success' : 'danger'} dot>
                        {gym.is_active ? 'Active' : 'Suspended'}
                      </Badge>
                    </div>
                  </div>

                  <div className="px-5 pb-4 -mt-7 relative z-10 space-y-3">
                    <div className="flex items-end gap-3">
                      {gym.logo_url ? (
                        <img
                          src={gym.logo_url}
                          alt={gym.name}
                          className="w-14 h-14 rounded-card object-cover border-2 border-white bg-white shadow-md flex-shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-card bg-[#14263D] border-2 border-white text-white flex items-center justify-center font-bold text-sm shadow-md flex-shrink-0">
                          {gym.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 pt-2">
                        <h3 className="font-bold text-sm text-[#14263D] truncate">{gym.name}</h3>
                        <p className="text-[11px] font-mono text-slate-400 truncate">
                          {gym.slug || `gym-${gym.id}`}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-[#E2E8F0]">
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{gym.address || 'No address'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{gym.contact_email || '—'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>{gym.contact_phone || '—'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-[#0F766E] flex-shrink-0" />
                        <span className="font-semibold text-[#14263D]">{memberCount} members</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0]">
                  <Button size="sm" variant="secondary" icon={Eye} onClick={() => setInspectGym(gym)}>
                    Inspect
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="ghost" icon={Edit3} onClick={() => openEditModal(gym)} />
                    <Button
                      size="sm"
                      variant={gym.is_active ? 'dangerOutline' : 'teal'}
                      icon={Power}
                      onClick={() => handleToggleStatus(gym)}
                    >
                      {gym.is_active ? 'Suspend' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateGymModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />

      {/* Inspect Modal */}
      <Modal
        isOpen={Boolean(inspectGym)}
        onClose={() => setInspectGym(null)}
        title={inspectGym?.name || 'Tenant Profile'}
        subtitle={`Tenant ID #${inspectGym?.id} · Timezone ${inspectGym?.timezone || 'Asia/Kolkata'}`}
        icon={Building2}
      >
        {inspectGym && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-4 p-4 rounded-interactive bg-[#F8FAFC] border border-[#E2E8F0]">
              {inspectGym.logo_url ? (
                <img
                  src={inspectGym.logo_url}
                  alt={inspectGym.name}
                  className="w-16 h-16 rounded-interactive object-cover border border-[#E2E8F0] bg-white"
                />
              ) : (
                <div className="w-16 h-16 rounded-interactive bg-[#14263D] text-white flex items-center justify-center font-bold text-lg">
                  {inspectGym.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h4 className="text-sm font-bold text-[#14263D]">{inspectGym.name}</h4>
                <p className="text-slate-500 mt-0.5">{inspectGym.address || 'No address'}</p>
                <div className="mt-2">
                  <Badge tone={inspectGym.is_active ? 'success' : 'danger'} dot>
                    {inspectGym.is_active ? 'Active Tenant' : 'Suspended'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-interactive border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Primary Owner</p>
                <p className="font-semibold text-[#14263D] mt-0.5">{inspectGym.owner_name || '—'}</p>
              </div>
              <div className="p-3 rounded-interactive border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Contact Email</p>
                <p className="font-semibold text-[#14263D] mt-0.5 truncate">{inspectGym.contact_email || '—'}</p>
              </div>
              <div className="p-3 rounded-interactive border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Phone</p>
                <p className="font-semibold text-[#14263D] mt-0.5">{inspectGym.contact_phone || '—'}</p>
              </div>
              <div className="p-3 rounded-interactive border border-[#E2E8F0]">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Logo Storage Key</p>
                <p className="font-mono text-[11px] text-slate-600 mt-0.5 truncate">
                  {inspectGym.logo_storage_key || 'Not uploaded'}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editGym)}
        onClose={() => setEditGym(null)}
        title={`Edit ${editGym?.name || 'Gym'}`}
        icon={Edit3}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Gym Name"
            required
            value={editForm.name}
            onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Address"
            value={editForm.address}
            onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Email"
              type="email"
              value={editForm.contact_email}
              onChange={(e) => setEditForm((p) => ({ ...p, contact_email: e.target.value }))}
            />
            <Input
              label="Contact Phone"
              value={editForm.contact_phone}
              onChange={(e) => setEditForm((p) => ({ ...p, contact_phone: e.target.value }))}
            />
          </div>
          <Select
            label="Timezone"
            value={editForm.timezone}
            onChange={(e) => setEditForm((p) => ({ ...p, timezone: e.target.value }))}
            options={[
              { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
              { value: 'UTC', label: 'UTC' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="secondary" onClick={() => setEditGym(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Tenant Profile
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
