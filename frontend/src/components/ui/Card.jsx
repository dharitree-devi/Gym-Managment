import React from 'react';

export function Card({ title, subtitle, action, children, className = '', noPadding = false }) {
  return (
    <div className={`bg-white rounded-card border border-[#E2E8F0] shadow-xs overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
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
  blue: 'text-[#2563EB] bg-blue-50',
  teal: 'text-[#0F766E] bg-teal-50',
  navy: 'text-[#14263D] bg-slate-100',
  success: 'text-[#15803D] bg-green-50',
  warning: 'text-[#D97706] bg-amber-50',
  danger: 'text-[#B91C1C] bg-red-50',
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

  return (
    <div
      onClick={onClick}
      className={`bg-white p-5 rounded-card border border-[#E2E8F0] shadow-xs transition ${
        onClick ? 'cursor-pointer hover:border-[#2563EB] hover:shadow-sm' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">{label}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-interactive flex items-center justify-center ${ACCENT_MAP[accent] || ACCENT_MAP.blue}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="mt-3.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl sm:text-3xl font-extrabold text-[#14263D] tracking-tight">{value}</span>
        {trend && (
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${toneClass}`}>
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
