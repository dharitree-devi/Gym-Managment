import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Zap,
  ShieldCheck,
  Activity,
  Building2,
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  Lock,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDefaultRouteForRole } from '../routes/ProtectedRoute';
import { Button, Input, Modal } from '../components/ui';

const QUOTES = [
  "Multi-tenant isolation ensures every gym's members, revenue, and records remain strictly private.",
  'Unify gym onboarding, membership billing, trainer rosters, and QR check-ins in one workspace.',
  'Built for growing fitness brands — fast, clean, and role-secured from day one.',
];

const REMEMBER_EMAIL_KEY = 'jovix_remembered_email';

export default function Login() {
  const { login, currentUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBER_EMAIL_KEY) || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY)));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    if (currentUser) {
      navigate(getDefaultRouteForRole(currentUser.role), { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    const t = setInterval(() => setQuoteIndex((p) => (p + 1) % QUOTES.length), 4500);
    return () => clearInterval(t);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      const { user } = await login(email, password);
      toast.success(`Signed in as ${user.full_name}`, 'Welcome back');
      const target = location.state?.from?.pathname || getDefaultRouteForRole(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    toast.info(
      `Reset request logged for ${resetEmail}. Contact your gym administrator if you need immediate access.`,
      'Reset Requested'
    );
    setResetEmail('');
    setForgotOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC] font-sans">
      {/* Left Brand & Architecture Showcase */}
      <div className="hidden lg:flex lg:w-[52%] relative bg-[#14263D] overflow-hidden items-center justify-center p-14">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&auto=format&fit=crop&q=80"
            alt="Gym Management Platform"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#14263D] via-[#14263D]/95 to-[#0F766E]/40" />
        </div>

        {/* Subtle decorative circles */}
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#2563EB]/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#0F766E]/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-lg space-y-9 text-white">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-card bg-gradient-to-br from-[#2563EB] to-[#0F766E] flex items-center justify-center shadow-lg">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Jovix Gym ERP</h2>
              <p className="text-[11px] text-teal-300 font-semibold uppercase tracking-widest">
                Multi-Tenant Fitness SaaS
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
              Run every gym operation from one secure command center.
            </h3>
            <div className="min-h-[84px] flex flex-col justify-center bg-white/5 border border-white/10 rounded-card p-4 backdrop-blur-xs">
              <p className="text-sm font-medium text-slate-100 leading-relaxed">
                &ldquo;{QUOTES[quoteIndex]}&rdquo;
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-700/70">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-interactive bg-teal-500/15 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-teal-300" />
              </div>
              <span className="text-xs font-semibold text-slate-200">Tenant Isolated</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-interactive bg-blue-500/15 flex items-center justify-center">
                <Activity className="w-4 h-4 text-blue-300" />
              </div>
              <span className="text-xs font-semibold text-slate-200">QR Check-Ins</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-interactive bg-emerald-500/15 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-emerald-300" />
              </div>
              <span className="text-xs font-semibold text-slate-200">Custom Logos</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Clean Sign-In Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-[#F8FAFC]">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-card shadow-xl border border-[#E2E8F0] p-7 sm:p-10">
            <div className="mb-7">
              <div className="flex items-center gap-2.5 lg:hidden mb-5">
                <div className="w-9 h-9 rounded-interactive bg-[#14263D] flex items-center justify-center shadow-sm">
                  <Zap className="w-4 h-4 text-teal-300" />
                </div>
                <div>
                  <span className="font-bold text-sm text-[#14263D] block leading-tight">
                    Jovix Gym ERP
                  </span>
                  <span className="text-[10px] text-[#0F766E] font-semibold uppercase tracking-wider">
                    Multi-Tenant SaaS
                  </span>
                </div>
              </div>

              <h1 className="text-2xl font-extrabold text-[#14263D] tracking-tight">
                Sign in to your account
              </h1>
              <p className="text-xs text-slate-500 mt-1.5">
                Enter your registered email and password to access your workspace
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-[#B91C1C] text-xs rounded-interactive font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                required
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@yourgym.com"
                autoComplete="email"
              />

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide"
                  >
                    Password <span className="text-[#B91C1C]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setForgotOpen(true);
                    }}
                    className="text-xs text-[#2563EB] font-semibold hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full pl-9 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-interactive text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>Remember my email on this device</span>
              </label>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                className="w-full mt-2"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            <div className="mt-7 pt-5 border-t border-[#E2E8F0] flex items-center justify-center gap-2 text-[11px] text-slate-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Protected by JWT Authentication &amp; Tenant Isolation</span>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Account Password"
        subtitle="Account recovery is verified per gym tenant"
        icon={KeyRound}
        size="sm"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Enter your registered email address to request a password reset from your Gym Admin or
            Platform Administrator.
          </p>
          <Input
            label="Registered Email"
            type="email"
            required
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="name@yourgym.com"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Request Reset
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
