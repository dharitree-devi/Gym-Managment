import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-[#2563EB] hover:bg-blue-700 text-white shadow-sm focus:ring-[#2563EB]',
  teal: 'bg-[#0F766E] hover:bg-teal-800 text-white shadow-sm focus:ring-[#0F766E]',
  navy: 'bg-[#14263D] hover:bg-[#1e385c] text-white shadow-sm focus:ring-[#14263D]',
  secondary: 'bg-white hover:bg-slate-50 text-slate-700 border border-[#E2E8F0] focus:ring-[#2563EB]',
  ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 focus:ring-slate-300',
  danger: 'bg-[#B91C1C] hover:bg-red-800 text-white shadow-sm focus:ring-[#B91C1C]',
  dangerOutline: 'bg-white hover:bg-red-50 text-[#B91C1C] border border-red-200 focus:ring-[#B91C1C]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-xs',
  lg: 'px-5 py-2.5 text-sm',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  className = '',
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold rounded-interactive transition focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        Icon && <Icon className="w-4 h-4 flex-shrink-0" />
      )}
      {children}
    </button>
  );
}
