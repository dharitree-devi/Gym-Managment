import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function GymAdminDashboard({ selectedGym, setSelectedGym, members, onAddMember }) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('Standard');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name) return;
    onAddMember({ name, plan, status: 'Active', joined: new Date().toLocaleDateString() });
    setName('');
    setIsOpen(false);
  };

  return (
    <div className='space-y-6 max-w-7xl mx-auto'>
      <div className='flex items-center justify-between'>
        <div>
          <div className='flex items-center space-x-2'>
            <span className='bg-[#0F766E] text-white text-[10px] font-bold px-2 py-0.5 rounded'>Tenant Active</span>
            <h1 className='text-2xl font-bold text-[#14263D]'>{selectedGym}</h1>
          </div>
          <p className='text-xs text-slate-500 mt-0.5'>Manage gym members and trainers</p>
        </div>
        <div className='flex items-center space-x-3'>
          <select value={selectedGym} onChange={(e) => setSelectedGym(e.target.value)} className='bg-white border border-[#E2E8F0] px-3 py-2 rounded-interactive text-xs font-semibold'>
            <option>Fitness Pro Gym</option>
            <option>Iron House Gym</option>
          </select>
          <button onClick={() => setIsOpen(true)} className='bg-[#0F766E] hover:bg-teal-800 text-white px-4 py-2 rounded-interactive text-xs font-semibold flex items-center space-x-2 shadow'>
            <Plus className='w-4 h-4' /><span>Add Member</span>
          </button>
        </div>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-4 gap-5'>
        <div className='bg-white p-5 rounded-card border border-[#E2E8F0]'><span className='text-xs font-semibold text-slate-500 uppercase'>Members</span><p className='text-3xl font-extrabold text-[#14263D] mt-2'>{members.length + 1240}</p></div>
        <div className='bg-white p-5 rounded-card border border-[#E2E8F0]'><span className='text-xs font-semibold text-slate-500 uppercase'>Trainers</span><p className='text-3xl font-extrabold text-[#14263D] mt-2'>12</p></div>
        <div className='bg-white p-5 rounded-card border border-[#E2E8F0]'><span className='text-xs font-semibold text-slate-500 uppercase'>Check-ins</span><p className='text-3xl font-extrabold text-[#14263D] mt-2'>342</p></div>
        <div className='bg-white p-5 rounded-card border border-[#E2E8F0]'><span className='text-xs font-semibold text-slate-500 uppercase'>Revenue</span><p className='text-3xl font-extrabold text-[#14263D] mt-2'>₹1.25L</p></div>
      </div>

      <div className='bg-white rounded-card border border-[#E2E8F0] overflow-hidden shadow-xs'>
        <div className='px-6 py-4 border-b border-[#E2E8F0]'>
          <h3 className='font-bold text-[#14263D] text-sm'>Gym Members Directory</h3>
        </div>
        <table className='w-full text-left border-collapse text-xs'>
          <thead>
            <tr className='bg-[#F8FAFC] text-[11px] font-bold text-slate-500 uppercase border-b border-[#E2E8F0]'>
              <th className='py-3 px-5'>Member</th><th className='py-3 px-5'>Plan</th><th className='py-3 px-5'>Status</th><th className='py-3 px-5'>Joined</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-[#E2E8F0]'>
            {members.map((m, idx) => (
              <tr key={idx} className='hover:bg-slate-50'>
                <td className='py-3.5 px-5 font-bold text-[#14263D]'>{m.name}</td>
                <td className='py-3.5 px-5'><span className='bg-blue-50 text-[#2563EB] px-2 py-0.5 rounded text-[10px] font-semibold'>{m.plan}</span></td>
                <td className='py-3.5 px-5'><span className='bg-green-100 text-[#15803D] px-2 py-0.5 rounded text-[10px] font-semibold'>{m.status}</span></td>
                <td className='py-3.5 px-5 text-slate-500'>{m.joined}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isOpen && (
        <div className='fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50'>
          <div className='bg-white w-full max-w-md rounded-card shadow-2xl border border-[#E2E8F0] overflow-hidden'>
            <div className='bg-[#14263D] px-6 py-4 flex items-center justify-between text-white'>
              <h3 className='font-bold text-base'>Add New Gym Member</h3>
              <button onClick={() => setIsOpen(false)} className='text-slate-300 hover:text-white'><X className='w-5 h-5' /></button>
            </div>
            <form onSubmit={handleSubmit} className='p-6 space-y-4'>
              <div>
                <label className='block text-xs font-bold text-slate-700 uppercase mb-1'>Name *</label>
                <input type='text' required value={name} onChange={e => setName(e.target.value)} placeholder='John Doe' className='w-full px-3 py-2 border border-[#E2E8F0] rounded-interactive text-xs' />
              </div>
              <div>
                <label className='block text-xs font-bold text-slate-700 uppercase mb-1'>Plan</label>
                <select value={plan} onChange={e => setPlan(e.target.value)} className='w-full px-3 py-2 border border-[#E2E8F0] rounded-interactive text-xs bg-white'>
                  <option value='Basic'>Basic</option><option value='Standard'>Standard</option><option value='Premium'>Premium</option>
                </select>
              </div>
              <div className='flex items-center justify-end space-x-3 pt-4 border-t border-[#E2E8F0]'>
                <button type='button' onClick={() => setIsOpen(false)} className='px-4 py-2 border text-slate-600 rounded-interactive text-xs font-semibold'>Cancel</button>
                <button type='submit' className='px-5 py-2 bg-[#2563EB] text-white rounded-interactive text-xs font-semibold shadow'>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
