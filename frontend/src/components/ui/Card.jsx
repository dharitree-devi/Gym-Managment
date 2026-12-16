import React from 'react';
import { TrendingUp } from 'lucide-react';

export function Card({ title, subtitle, action, children, className = '', noPadding = false }) {
  return (
    <div className={`bg-white rounded-card border border-[#E2E8F0] shadow-xs overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-white to-[#F8FAFC]/60">
          <div>
            {title && <h3 className="font-bold text-[#14263D] text-sm">{title}</h3>}
            {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-6'}>{children}</div>
    </div>
  );
}

const ACCENT_MAP = {
  blue: { icon: 'text-[#2563EB] bg-blue-50 ring-blue-100', bar: 'bg-[#2563EB]' },
  teal: { icon: 'text-[#0F766E] bg-teal-50 ring-teal-100', bar: 'bg-[#0F766E]' },
  navy: { icon: 'text-[#14263D] bg-slate-100 ring-slate-200', bar: 'bg-[#14263D]' },
  success: { icon: 'text-[#15803D] bg-green-50 ring-green-100', bar: 'bg-[#15803D]' },
  warning: { icon: 'text-[#D97706] bg-amber-50 ring-amber-100', bar: 'bg-[#D97706]' },
  danger: { icon: 'text-[#B91C1C] bg-red-50 ring-red-100', bar: 'bg-[#B91C1C]' },
};

export function KpiCard({
  label,
  value,
  trend,
  trendTone = 'success',
  icon: Icon,
  accent = 'blue',
  onClick,
}) {
  const toneClass =
    trendTone === 'warning'
      ? 'text-[#D97706] bg-amber-50'
      : trendTone === 'danger'
      ? 'text-[#B91C1C] bg-red-50'
      : trendTone === 'neutral'
      ? 'text-slate-600 bg-slate-100'
      : 'text-[#15803D] bg-green-50';

  const style = ACCENT_MAP[accent] || ACCENT_MAP.blue;

  return (
    <div
      onClick={onClick}
      className={`relative bg-white p-5 rounded-card border border-[#E2E8F0] shadow-xs transition-all duration-200 hover:shadow-md overflow-hidden ${
        onClick ? 'cursor-pointer hover:border-[#2563EB] hover:-translate-y-0.5' : ''
      }`}
    >
      <div className={`absolute top-0 inset-x-0 h-1 ${style.bar}`} />
      <div className="flex items-center justify-between pt-0.5">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-interactive ring-1 flex items-center justify-center ${style.icon}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="mt-3.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl sm:text-3xl font-extrabold text-[#14263D] tracking-tight">{value}</span>
        {trend && (
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${toneClass}`}>
            {trendTone === 'success' && <TrendingUp className="w-3 h-3" />}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
