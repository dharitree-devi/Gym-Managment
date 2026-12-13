import React from 'react';
export default function AuditLogsView() {
  return (
    <div className='space-y-6 max-w-7xl mx-auto'>
      <div><h1 className='text-2xl font-bold text-[#14263D]'>Security & Audit Logs</h1><p className='text-xs text-slate-500 mt-0.5'>Immutable audit trail of tenant actions, check-ins, and admin operations</p></div>
      <div className='bg-white rounded-card border border-[#E2E8F0] overflow-hidden shadow-xs'>
        <table className='w-full text-left border-collapse text-xs'>
          <thead><tr className='bg-[#F8FAFC] text-[11px] font-bold text-slate-500 uppercase border-b'><th className='py-3 px-5'>Timestamp</th><th className='py-3 px-5'>User / Role</th><th className='py-3 px-5'>Action</th><th className='py-3 px-5'>Tenant Gym</th><th className='py-3 px-5'>Status</th></tr></thead>
          <tbody className='divide-y divide-[#E2E8F0]'>
            <tr><td className='py-3 px-5 text-slate-500'>13 Dec 2026, 16:20</td><td className='py-3 px-5 font-bold'>superadmin@jovixgym.com</td><td className='py-3 px-5'>CREATE_GYM</td><td className='py-3 px-5'>Fitness Pro Gym</td><td className='py-3 px-5 text-[#15803D] font-semibold'>SUCCESS</td></tr>
            <tr><td className='py-3 px-5 text-slate-500'>13 Dec 2026, 16:15</td><td className='py-3 px-5 font-bold'>admin@gympro.com</td><td className='py-3 px-5'>QR_CHECKIN</td><td className='py-3 px-5'>Fitness Pro Gym</td><td className='py-3 px-5 text-[#15803D] font-semibold'>VERIFIED</td></tr>
            <tr><td className='py-3 px-5 text-slate-500'>13 Dec 2026, 15:40</td><td className='py-3 px-5 font-bold'>admin@gympro.com</td><td className='py-3 px-5'>ADD_MEMBER</td><td className='py-3 px-5'>Fitness Pro Gym</td><td className='py-3 px-5 text-[#15803D] font-semibold'>SUCCESS</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
