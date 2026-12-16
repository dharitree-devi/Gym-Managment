import React, { useEffect, useRef, useState } from 'react';
import { Upload, Save, Building2, ShieldCheck, Image as ImageIcon } from 'lucide-react';
import { useAuth, validateLogoFile } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Input, Select } from '../components/ui';

export default function SettingsView() {
  const { currentUser, activeGym, updateGym, uploadGymLogo } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const [gymForm, setGymForm] = useState({
    name: activeGym?.name || '',
    contact_email: activeGym?.contact_email || '',
    contact_phone: activeGym?.contact_phone || '',
    address: activeGym?.address || '',
    timezone: activeGym?.timezone || 'Asia/Kolkata',
    attendance_grace_minutes: String(activeGym?.attendance_grace_minutes ?? 15),
  });

  const [platformForm, setPlatformForm] = useState({
    platformName: 'Jovix Gym Management System',
    supportEmail: 'support@jovixgym.com',
    defaultTimezone: 'Asia/Kolkata',
    logoMaxMb: '2',
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activeGym) {
      setGymForm({
        name: activeGym.name || '',
        contact_email: activeGym.contact_email || '',
        contact_phone: activeGym.contact_phone || '',
        address: activeGym.address || '',
        timezone: activeGym.timezone || 'Asia/Kolkata',
        attendance_grace_minutes: String(activeGym.attendance_grace_minutes ?? 15),
      });
    }
  }, [activeGym]);

  const handleSaveGym = async (e) => {
    e.preventDefault();
    if (!activeGym) return;
    setSaving(true);
    try {
      await updateGym(activeGym.id, {
        ...gymForm,
        attendance_grace_minutes: Number(gymForm.attendance_grace_minutes) || 15,
      });
      toast.success('Gym profile settings updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Failed to save gym profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoChange = async (file) => {
    if (!file || !activeGym) return;
    const validationError = validateLogoFile(file);
    if (validationError) {
      toast.error(validationError, 'Invalid Logo');
      return;
    }
    try {
      await uploadGymLogo(activeGym.id, file);
      toast.success('Gym logo updated across your dashboard.', 'Logo Uploaded');
    } catch (err) {
      toast.error(err.message || 'Failed to upload logo.');
    }
  };

  const handleSavePlatform = (e) => {
    e.preventDefault();
    toast.success('Platform configuration saved.', 'Settings Updated');
  };

  if (isSuperAdmin) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">Platform Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure global branding, storage adapter defaults, and multi-tenant security policies
          </p>
        </div>

        <Card title="Global Platform Configuration" subtitle="Applies across the Jovix SaaS control plane">
          <form onSubmit={handleSavePlatform} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Platform Name"
                value={platformForm.platformName}
                onChange={(e) => setPlatformForm((p) => ({ ...p, platformName: e.target.value }))}
              />
              <Input
                label="Platform Support Email"
                type="email"
                value={platformForm.supportEmail}
                onChange={(e) => setPlatformForm((p) => ({ ...p, supportEmail: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Default Gym Timezone"
                value={platformForm.defaultTimezone}
                onChange={(e) => setPlatformForm((p) => ({ ...p, defaultTimezone: e.target.value }))}
                options={[
                  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                  { value: 'UTC', label: 'UTC' },
                ]}
              />
              <Input
                label="Max Gym Logo Size (MB)"
                type="number"
                min="1"
                max="10"
                value={platformForm.logoMaxMb}
                onChange={(e) => setPlatformForm((p) => ({ ...p, logoMaxMb: e.target.value }))}
              />
            </div>
            <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
              <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
                Per-gym custom color themes disabled in MVP (shared design system enforced)
              </span>
              <Button type="submit" variant="primary" icon={Save}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">Gym Profile & Logo</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Update your gym&apos;s public identity, logo, and operational settings
          </p>
        </div>
        <Badge tone="teal" dot>
          Tenant ID #{activeGym?.id}
        </Badge>
      </div>

      {/* Tenant Logo Management Card */}
      <Card
        title="Tenant Gym Logo"
        subtitle="Displayed in the sidebar across your Admin, Trainer, and Customer dashboards"
      >
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {activeGym?.logo_url ? (
            <img
              src={activeGym.logo_url}
              alt={activeGym.name}
              className="w-24 h-24 rounded-card object-cover border border-[#E2E8F0] bg-white shadow-xs"
            />
          ) : (
            <div className="w-24 h-24 rounded-card bg-[#14263D] text-white flex items-center justify-center font-bold text-xl">
              {(activeGym?.name || 'JG').slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="flex-1 space-y-2 text-center sm:text-left">
            <p className="text-xs font-bold text-[#14263D]">
              {activeGym?.logo_storage_key ? 'Custom Logo Active' : 'No Custom Logo Uploaded'}
            </p>
            <p className="text-[11px] text-slate-500">
              Accepted formats: PNG, JPG, WebP (Max 2MB). Stored via `POST /api/v1/gyms/me/logo`.
            </p>
            {activeGym?.logo_storage_key && (
              <p className="text-[10px] font-mono text-slate-400">
                Key: {activeGym.logo_storage_key}
              </p>
            )}
            <div className="pt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleLogoChange(e.target.files?.[0])}
              />
              <Button
                variant="teal"
                size="sm"
                icon={activeGym?.logo_url ? ImageIcon : Upload}
                onClick={() => fileInputRef.current?.click()}
              >
                {activeGym?.logo_url ? 'Replace Gym Logo' : 'Upload Gym Logo'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Gym Profile Form */}
      <Card title="Gym Details & Operational Preferences" icon={Building2}>
        <form onSubmit={handleSaveGym} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Gym Name"
              required
              value={gymForm.name}
              onChange={(e) => setGymForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Support Email"
              type="email"
              value={gymForm.contact_email}
              onChange={(e) => setGymForm((p) => ({ ...p, contact_email: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contact Phone"
              value={gymForm.contact_phone}
              onChange={(e) => setGymForm((p) => ({ ...p, contact_phone: e.target.value }))}
            />
            <Input
              label="Address"
              value={gymForm.address}
              onChange={(e) => setGymForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Gym Timezone"
              value={gymForm.timezone}
              onChange={(e) => setGymForm((p) => ({ ...p, timezone: e.target.value }))}
              options={[
                { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
                { value: 'UTC', label: 'UTC' },
              ]}
            />
            <Input
              label="Attendance Grace Window (Minutes)"
              type="number"
              min="0"
              max="60"
              value={gymForm.attendance_grace_minutes}
              onChange={(e) =>
                setGymForm((p) => ({ ...p, attendance_grace_minutes: e.target.value }))
              }
            />
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] flex justify-end">
            <Button type="submit" variant="primary" icon={Save} loading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
