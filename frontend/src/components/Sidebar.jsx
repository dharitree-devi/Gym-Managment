import React from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  DollarSign, 
  Activity, 
  Settings, 
  FileText, 
  LogOut, 
  Zap 
} from 'lucide-react';

export default function Sidebar({ activeView, setActiveView, currentUser, onLogout }) {
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const getBtnClass = (viewName) => {
    const isActive = activeView === viewName;
    return `w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-interactive text-sm font-medium transition ${isActive ? 'bg-[#2563EB] text-white shadow' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`;
  };

  return (
    <aside className="w-64 bg-[#14263D] text-white flex flex-col flex-shrink-0 border-r border-slate-800">
      <div className="p-5 flex items-center space-x-3 border-b border-slate-700">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#0F766E] flex items-center justify-center shadow-md">
          <Zap className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="font-bold text-base tracking-wide text-white">Jovix Gym ERP</h2>
          <p className="text-[11px] text-teal-300 uppercase tracking-wider font-medium">Multi-Tenant SaaS</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        <button 
          onClick={() => setActiveView(isSuperAdmin ? 'super-admin' : 'gym-admin')} 
          className={getBtnClass(isSuperAdmin ? 'super-admin' : 'gym-admin')}
        >
          <LayoutDashboard className="w-5 h-5 text-blue-200" />
          <span>Dashboard</span>
        </button>

        {isSuperAdmin && (
          <button 
            onClick={() => setActiveView('super-admin')} 
            className={getBtnClass('super-admin')}
          >
            <Building2 className="w-5 h-5 text-teal-300" />
            <span>Gyms Management</span>
          </button>
        )}

        <button 
          onClick={() => setActiveView('gym-admin')} 
          className={getBtnClass('gym-admin')}
        >
          <Users className="w-5 h-5 text-blue-300" />
          <span>Members & Trainers</span>
        </button>

        <button 
          onClick={() => setActiveView('revenue')} 
          className={getBtnClass('revenue')}
        >
          <DollarSign className="w-5 h-5 text-teal-300" />
          <span>Revenue & Plans</span>
        </button>

        <button 
          onClick={() => setActiveView('system')} 
          className={getBtnClass('system')}
        >
          <Activity className="w-5 h-5 text-blue-300" />
          <span>System Monitor</span>
        </button>

        <button 
          onClick={() => setActiveView('settings')} 
          className={getBtnClass('settings')}
        >
          <Settings className="w-5 h-5 text-slate-400" />
          <span>Settings</span>
        </button>

        <button 
          onClick={() => setActiveView('logs')} 
          className={getBtnClass('logs')}
        >
          <FileText className="w-5 h-5 text-slate-400" />
          <span>Audit Logs</span>
        </button>
      </nav>

      <div className="p-4 border-t border-slate-700 bg-[#101e30]">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#0F766E] to-[#2563EB] flex items-center justify-center font-bold text-white text-sm shadow">
            {currentUser?.email ? currentUser.email[0].toUpperCase() : 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-white truncate">{currentUser?.email || 'user@jovix.com'}</p>
            <p className="text-[10px] text-teal-300 truncate">{isSuperAdmin ? 'Super Administrator' : 'Gym Administrator'}</p>
          </div>
          <button 
            onClick={onLogout}
            className="ml-auto text-slate-400 hover:text-white transition"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
