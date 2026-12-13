import React from 'react';
export default function SettingsView() {
  return (
    <div className='space-y-6 max-w-4xl mx-auto'>
      <div><h1 className='text-2xl font-bold text-[#14263D]'>Platform & Gym Settings</h1><p className='text-xs text-slate-500 mt-0.5'>Configure global branding, logo storage adapters, email notifications, and security policies</p></div>
      <div className='bg-white p-6 rounded-card border border-[#E2E8F0] space-y-4'>
        <h3 className='font-bold text-sm text-[#14263D] border-b pb-3'>Branding & Logo Settings</h3>
        <div><label className='block text-xs font-bold text-slate-700 uppercase mb-1'>Platform Name</label><input type='text' defaultValue='Jovix Gym Management System' className='w-full px-3 py-2 border rounded-interactive text-xs' /></div>
        <div><label className='block text-xs font-bold text-slate-700 uppercase mb-1'>Support Email</label><input type='email' defaultValue='support@jovixgym.com' className='w-full px-3 py-2 border rounded-interactive text-xs' /></div>
        <button className='bg-[#2563EB] text-white px-4 py-2 rounded-interactive text-xs font-semibold shadow'>Save Changes</button>
      </div>
    </div>
  );
}
