import React from 'react';
import { Search, Bell } from 'lucide-react';

export default function Navbar({ currentUser, notificationsCount = 3 }) {
  const roleDisplay = currentUser?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Gym Manager';
  const subtitleDisplay = currentUser?.role === 'SUPER_ADMIN' ? 'Platform Control' : 'Tenant Admin';

  return (
    <header className="h-16 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between shadow-xs">
      <div className="flex items-center space-x-4 w-96">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input 
            type="text" 
            placeholder="Search gyms, members, users..." 
            className="w-full pl-9 pr-4 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-interactive text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex items-center space-x-5">
        <div className="relative cursor-pointer">
          <Bell className="w-5 h-5 text-slate-600 hover:text-[#2563EB] transition" />
          <span className="absolute -top-1 -right-1 bg-[#B91C1C] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
            {notificationsCount}
          </span>
        </div>

        <div className="flex items-center space-x-3 border-l pl-5 border-slate-200">
          <img 
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100" 
            alt="Avatar" 
            className="w-9 h-9 rounded-full object-cover border-2 border-[#2563EB]"
          />
          <div>
            <p className="text-xs font-bold text-slate-800">{roleDisplay}</p>
            <p className="text-[10px] text-slate-500">{subtitleDisplay}</p>
          </div>
        </div>
      </div>
    </header>
  );
}

