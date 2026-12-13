import React from 'react';
import { Building2, Users, DollarSign, ShieldCheck, Plus, MoreVertical } from 'lucide-react';

export default function SuperAdminDashboard({ gyms, onOpenCreateGym, onSwitchToGymAdmin }) {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#14263D]">Super Admin Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">Overall platform overview and multi-tenant statistics</p>
        </div>
        <button 
          onClick={onOpenCreateGym}
          className="bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 rounded-interactive text-xs font-semibold flex items-center space-x-2 shadow transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Gym</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-card border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500 uppercase">Total Gyms</span><Building2 className="w-5 h-5 text-[#2563EB]" /></div>
          <div className="mt-4 flex items-baseline justify-between"><span className="text-3xl font-extrabold text-[#14263D]">{gyms.length + 7}</span><span className="text-xs font-medium text-[#15803D] bg-green-50 px-2 py-0.5 rounded">+1 this month</span></div>
        </div>
        <div className="bg-white p-5 rounded-card border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500 uppercase">Total Users</span><Users className="w-5 h-5 text-[#0F766E]" /></div>
          <div className="mt-4 flex items-baseline justify-between"><span className="text-3xl font-extrabold text-[#14263D]">8,450</span><span className="text-xs font-medium text-[#15803D] bg-green-50 px-2 py-0.5 rounded">+12%</span></div>
        </div>
        <div className="bg-white p-5 rounded-card border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500 uppercase">Monthly Revenue</span><DollarSign className="w-5 h-5 text-[#D97706]" /></div>
          <div className="mt-4 flex items-baseline justify-between"><span className="text-3xl font-extrabold text-[#14263D]">₹4,75,000</span><span className="text-xs font-medium text-[#15803D] bg-green-50 px-2 py-0.5 rounded">+18%</span></div>
        </div>
        <div className="bg-white p-5 rounded-card border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500 uppercase">System Health</span><ShieldCheck className="w-5 h-5 text-[#15803D]" /></div>
          <div className="mt-4 flex items-baseline justify-between"><span className="text-3xl font-extrabold text-[#15803D]">99.9%</span><span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">Operational</span></div>
        </div>
      </div>

      <div className="bg-white rounded-card border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="font-bold text-[#14263D] text-sm">Registered Gyms & Tenants</h3>
          <span className="text-xs text-slate-500">Showing {gyms.length} active tenants</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] text-[11px] font-bold text-slate-500 uppercase border-b border-[#E2E8F0]">
                <th className="py-3 px-6">#</th>
                <th className="py-3 px-6">Gym Name</th>
                <th className="py-3 px-6">Location</th>
                <th className="py-3 px-6">Owner Email</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Total Members</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-xs">
              {gyms.map((gym, index) => (
                <tr key={gym.id} className="hover:bg-slate-50 transition">
                  <td className="py-3.5 px-6 font-medium text-slate-500">{index + 1}</td>
                  <td className="py-3.5 px-6 font-bold text-[#14263D] flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-md bg-[#14263D] text-white flex items-center justify-center text-[10px] font-bold">
                      {gym.name.substring(0, 2).toUpperCase()}
                    </div>
                    <span>{gym.name}</span>
                  </td>
                  <td className="py-3.5 px-6 text-slate-600">{gym.location}</td>
                  <td className="py-3.5 px-6 text-slate-600">{gym.owner}</td>
                  <td className="py-3.5 px-6">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${gym.status === 'Active' ? 'bg-green-100 text-[#15803D]' : 'bg-red-100 text-[#B91C1C]'}`}>
                      {gym.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 font-semibold text-slate-700">{gym.members}</td>
                  <td className="py-3.5 px-6 text-right space-x-2">
                    <button onClick={onSwitchToGymAdmin} className="px-2.5 py-1 bg-blue-50 text-[#2563EB] hover:bg-blue-100 font-semibold rounded transition">View</button>
                    <button className="text-slate-400 hover:text-slate-600"><MoreVertical className="w-4 h-4 inline" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
