import React, { useRef, useState } from 'react';
import { Building2, Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { Button, Input, Modal } from './ui';
import { validateLogoFile, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function CreateGymModal({ isOpen, onClose }) {
  const { createGymWithOwner } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setName('');
    setAddress('');
    setContactEmail('');
    setContactPhone('');
    setOwnerName('');
    setOwnerEmail('');
    setOwnerPassword('');
    setLogoFile(null);
    setLogoPreview(null);
    setError('');
  };

  const handleFileSelect = (file) => {
    setError('');
    if (!file) return;
    const validationErr = validateLogoFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !ownerEmail.trim()) {
      setError('Gym name and owner email are required.');
      return;
    }
    if (ownerPassword && ownerPassword.length < 8) {
      setError('Owner initial password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createGymWithOwner({
        name: name.trim(),
        address: address.trim(),
        contact_email: contactEmail.trim() || ownerEmail.trim(),
        contact_phone: contactPhone.trim(),
        owner_name: ownerName.trim() || `${name.trim()} Admin`,
        owner_email: ownerEmail.trim(),
        owner_password: ownerPassword || 'GymAdmin123!',
        logoFile,
      });
      toast.success(`Gym "${created.name}" onboarded with owner ${ownerEmail}.`, 'Tenant Created');
      resetForm();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create gym.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Create New Gym & Onboard Owner"
      subtitle="Provisions isolated tenant workspace, logo, and initial GYM_ADMIN account"
      icon={Building2}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-[#B91C1C] text-xs rounded-interactive font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Gym Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Apex Fitness Center"
          />
          <Input
            label="Contact Phone"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="+91 98765 43210"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Location / Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="123 Saheed Nagar, Bhubaneswar"
          />
          <Input
            label="Gym Support Email"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="hello@apexfitness.com"
          />
        </div>

        <div className="pt-2 border-t border-[#E2E8F0]">
          <p className="text-[11px] font-bold text-[#0F766E] uppercase tracking-wide mb-3">
            Initial Gym Owner (GYM_ADMIN)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Owner Full Name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Aarav Mehta"
            />
            <Input
              label="Owner Email"
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@apexfitness.com"
            />
            <Input
              label="Initial Password"
              type="password"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="Min 8 chars"
              hint="Defaults to GymAdmin123! if left empty"
            />
          </div>
        </div>

        {/* Logo Upload with Preview */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide mb-1.5">
            Gym Logo Upload
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleFileSelect(e.target.files?.[0])}
          />

          {logoPreview ? (
            <div className="flex items-center justify-between p-3.5 border border-[#E2E8F0] rounded-interactive bg-[#F8FAFC]">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={logoPreview}
                  alt="Gym logo preview"
                  className="w-14 h-14 rounded-interactive object-cover border border-[#E2E8F0] bg-white"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#14263D] truncate">{logoFile?.name}</p>
                  <p className="text-[11px] text-[#0F766E] font-medium">
                    Ready ({(logoFile?.size / 1024).toFixed(1)} KB)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={ImageIcon}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Change
                </Button>
                <Button
                  size="sm"
                  variant="dangerOutline"
                  icon={Trash2}
                  onClick={() => {
                    setLogoFile(null);
                    setLogoPreview(null);
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFileSelect(e.dataTransfer.files?.[0]);
              }}
              className={`border-2 border-dashed rounded-interactive p-5 text-center transition cursor-pointer ${
                dragOver
                  ? 'border-[#2563EB] bg-blue-50/50'
                  : 'border-[#E2E8F0] hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Upload className="w-7 h-7 text-[#0F766E] mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-700">
                Drag & drop gym logo here, or <span className="text-[#2563EB]">browse files</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                PNG, JPG, or WebP up to 2MB · Stored via tenant storage adapter
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
          <Button
            variant="secondary"
            onClick={() => {
              resetForm();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Create Gym & Owner
          </Button>
        </div>
      </form>
    </Modal>
  );
}
