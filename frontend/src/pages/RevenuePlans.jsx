import React from 'react';
import { DollarSign, ArrowUpRight, CreditCard, Shield } from 'lucide-react';
export default function RevenuePlans() {
  return (
    <div className='space-y-6 max-w-7xl mx-auto'>
      <div><h1 className='text-2xl font-bold text-[#14263D]'>Revenue & Membership Plans</h1><p className='text-xs text-slate-500 mt-0.5'>Manage subscription tiers, cash/UPI/online payments and billing cycles</p></div>
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        <div className='bg-white p-6 rounded-card border border-[#E2E8F0] shadow-xs'>
          <h3 className='font-bold text-sm text-[#14263D] mb-2'>Basic Monthly Tier</h3>
          <p className='text-3xl font-extrabold text-[#2563EB] mb-4'>₹1,499 <span className='text-xs text-slate-400 font-normal'>/month</span></p>
          <ul className='text-xs text-slate-600 space-y-2 mb-6'>
            <li>✓ Gym Floor Access</li>
            <li>✓ Locker Facility</li>
            <li>✗ Personal Training</li>
          </ul>
          <button className='w-full bg-[#2563EB] text-white py-2 rounded-interactive text-xs font-semibold'>Edit Plan</button>
        </div>
        <div className='bg-white p-6 rounded-card border-2 border-[#0F766E] shadow-md relative'>
          <span className='absolute -top-3 right-4 bg-[#0F766E] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full'>POPULAR</span>
          <h3 className='font-bold text-sm text-[#14263D] mb-2'>Standard Fitness Tier</h3>
          <p className='text-3xl font-extrabold text-[#0F766E] mb-4'>₹3,999 <span className='text-xs text-slate-400 font-normal'>/3 months</span></p>
          <ul className='text-xs text-slate-600 space-y-2 mb-6'>
            <li>✓ Full Gym Floor Access</li>
            <li>✓ Group Fitness Classes</li>
            <li>✓ Diet Plan Guidance</li>
          </ul>
          <button className='w-full bg-[#0F766E] text-white py-2 rounded-interactive text-xs font-semibold'>Edit Plan</button>
        </div>
        <div className='bg-white p-6 rounded-card border border-[#E2E8F0] shadow-xs'>
          <h3 className='font-bold text-sm text-[#14263D] mb-2'>VIP Premium Tier</h3>
          <p className='text-3xl font-extrabold text-[#14263D] mb-4'>₹12,999 <span className='text-xs text-slate-400 font-normal'>/year</span></p>
          <ul className='text-xs text-slate-600 space-y-2 mb-6'>
            <li>✓ All Standard Features</li>
            <li>✓ 1-on-1 Dedicated Trainer</li>
            <li>✓ Sauna & Spa Access</li>
          </ul>
          <button className='w-full bg-[#14263D] text-white py-2 rounded-interactive text-xs font-semibold'>Edit Plan</button>
        </div>
      </div>
    </div>
  );
}
