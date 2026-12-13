import React, { useState } from 'react';
import { Building2, Upload, X } from 'lucide-react';

export default function CreateGymModal({ isOpen, onClose, onGymCreated }) {
  const [newGymName, setNewGymName] = useState('');
  const [newGymAddress, setNewGymAddress] = useState('');
  const [newGymOwner, setNewGymOwner] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newGymName || !newGymOwner) return;
    onGymCreated({
      name: newGymName,
      location: newGymAddress || 'Bhubaneswar',
      owner: newGymOwner,
    });
    setNewGymName('');
    setNewGymAddress('');
    setNewGymOwner('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white w-full max-w-lg rounded-card shadow-2xl border border-[#E2E8F0] overflow-hidden">
        <div className="bg-[#14263D] px-6 py-4 flex items-center justify-between text-white">
          <h3 className="font-bold text-base flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-[#0F766E]" />
            <span>Create New Gym & Onboard Owner</span>
          </h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gym Name *</label>
            <input 
              type="text" 
              required
              value={newGymName}
              onChange={(e) => setNewGymName(e.target.value)}
              placeholder="e.g. Apex Fitness Center"
              className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-interactive text-xs focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Location / Address</label>
            <input 
              type="text" 
              value={newGymAddress}
              onChange={(e) => setNewGymAddress(e.target.value)}
              placeholder="e.g. 123 Fitness Avenue, Bhubaneswar"
              className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-interactive text-xs focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gym Owner Email *</label>
            <input 
              type="email" 
              required
              value={newGymOwner}
              onChange={(e) => setNewGymOwner(e.target.value)}
              placeholder="owner@apexhub.com"
              className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-interactive text-xs focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gym Logo Upload</label>
            <div className="border-2 border-dashed border-[#E2E8F0] rounded-interactive p-4 text-center hover:bg-slate-50 transition cursor-pointer">
              <Upload className="w-8 h-8 text-[#0F766E] mx-auto mb-1" />
              <p className="text-xs font-semibold text-slate-700">Drag & drop gym logo here, or click to browse</p>
              <p className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, SVG up to 2MB (Tenant isolated storage)</p>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[#E2E8F0]">
            <button 
              type="button" 
              onClick={onClose}
              className="px-4 py-2 border border-[#E2E8F0] text-slate-600 hover:bg-slate-100 rounded-interactive text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-interactive text-xs font-semibold shadow transition"
            >
              Create Gym
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
