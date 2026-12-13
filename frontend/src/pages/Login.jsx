import React, { useState, useEffect } from 'react';
import { Zap, ShieldCheck, Activity, Users, ArrowRight } from 'lucide-react';

const QUOTES = [
  "Multi-tenancy isolation ensures every gym's data remains secure and private.",
  "Manage members, track QR attendance, and scale your fitness business effortlessly.",
  "Empowering fitness entrepreneurs with lightning-fast analytics and real-time revenue."
];

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setQuoteIndex(p => (p + 1) % QUOTES.length), 4000);
    return () => clearInterval(t);
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    const sEmail = import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'superadmin@jovixgym.com';
    const sPass = import.meta.env.VITE_SUPER_ADMIN_PASSWORD || 'SuperAdmin123!';
    const gEmail = import.meta.env.VITE_GYM_ADMIN_EMAIL || 'admin@gympro.com';
    const gPass = import.meta.env.VITE_GYM_ADMIN_PASSWORD || 'GymAdmin123!';

    if (email === sEmail && password === sPass) {
      onLoginSuccess('super-admin', { name: 'Super Admin', role: 'SUPER_ADMIN', email });
    } else if (email === gEmail && password === gPass) {
      onLoginSuccess('gym-admin', { name: 'Gym Manager', role: 'GYM_ADMIN', email });
    } else {
      setError('Invalid credentials. Check .env file test accounts.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] font-sans">
      <div className="hidden md:flex md:w-1/2 relative bg-[#14263D] overflow-hidden items-center justify-center p-12">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&auto=format&fit=crop&q=80" alt="Gym" className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#14263D] via-[#14263D]/90 to-transparent"></div>
        </div>
        <div className="relative z-10 max-w-lg space-y-8 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-[#2563EB] flex items-center justify-center shadow-lg"><Zap className="w-7 h-7 text-white" /></div>
            <div><h2 className="text-xl font-bold">Jovix Gym ERP</h2><p className="text-xs text-teal-300 font-medium">Enterprise Fitness Management</p></div>
          </div>
          <div className="min-h-[120px] flex flex-col justify-center">
            <p className="text-lg font-medium text-slate-100 leading-relaxed italic">"{QUOTES[quoteIndex]}"</p>
            <p className="text-xs text-teal-300 font-bold mt-3 uppercase">— Jovix Fitness SaaS</p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-700/60">
            <div className="flex items-center space-x-2"><ShieldCheck className="w-5 h-5 text-teal-400" /><span className="text-xs font-semibold text-slate-300">Tenant Isolated</span></div>
            <div className="flex items-center space-x-2"><Activity className="w-5 h-5 text-blue-400" /><span className="text-xs font-semibold text-slate-300">QR Attendance</span></div>
            <div className="flex items-center space-x-2"><Users className="w-5 h-5 text-amber-400" /><span className="text-xs font-semibold text-slate-300">RBAC Security</span></div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 md:p-16 bg-[#F8FAFC]">
        <div className="bg-white w-full max-w-md rounded-card shadow-xl border border-[#E2E8F0] p-8 md:p-10">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-[#14263D]">Welcome Back</h1>
            <p className="text-xs text-slate-500 mt-1">Please sign in to access your dashboard</p>
          </div>
          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-[#B91C1C] text-xs rounded-interactive font-medium">{error}</div>}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Email Address</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@gympro.com" className="w-full px-4 py-3 rounded-interactive border border-[#E2E8F0] focus:ring-2 focus:ring-[#2563EB] focus:outline-none text-sm" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase">Password</label>
                <a href="#" className="text-xs text-[#2563EB] font-medium hover:underline">Forgot password?</a>
              </div>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••••••" className="w-full px-4 py-3 rounded-interactive border border-[#E2E8F0] focus:ring-2 focus:ring-[#2563EB] focus:outline-none text-sm" />
            </div>
            <button type="submit" className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-semibold py-3 rounded-interactive transition shadow-md text-sm flex items-center justify-center space-x-2 group mt-2">
              <span>Sign In to Portal</span><ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </button>
          </form>
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">Secured with JWT & Multi-Tenant RBAC.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

