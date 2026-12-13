import React from 'react';
import { Activity, Server, Database, ShieldCheck } from 'lucide-react';
export default function SystemMonitor() {
  return (
    <div className='space-y-6 max-w-7xl mx-auto'>
      <div><h1 className='text-2xl font-bold text-[#14263D]'>System Monitor & Health</h1><p className='text-xs text-slate-500 mt-0.5'>Real-time status of multi-tenant database clusters, FastAPI backend, and QR microservices</p></div>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        <div className='bg-white p-6 rounded-card border border-[#E2E8F0] space-y-4'>
          <div className='flex items-center justify-between'><h3 className='font-bold text-sm text-[#14263D] flex items-center space-x-2'><Database className='w-5 h-5 text-[#2563EB]' /><span>PostgreSQL Multi-Tenant DB</span></h3><span className='bg-green-100 text-[#15803D] text-xs font-bold px-2.5 py-0.5 rounded-full'>Operational</span></div>
          <p className='text-xs text-slate-600'>Active connections: 24/100. Replication lag: &lt; 2ms. Tenant isolation schema enforced.</p>
        </div>
        <div className='bg-white p-6 rounded-card border border-[#E2E8F0] space-y-4'>
          <div className='flex items-center justify-between'><h3 className='font-bold text-sm text-[#14263D] flex items-center space-x-2'><Server className='w-5 h-5 text-[#0F766E]' /><span>FastAPI Backend Service</span></h3><span className='bg-green-100 text-[#15803D] text-xs font-bold px-2.5 py-0.5 rounded-full'>Online</span></div>
          <p className='text-xs text-slate-600'>Uptime: 99.99%. Response time (avg): 34ms. JWT auth & refresh token rotation active.</p>
        </div>
      </div>
    </div>
  );
}
