import React from 'react';

const TONES = {
  success: 'bg-green-100 text-[#15803D]',
  warning: 'bg-amber-100 text-[#D97706]',
  danger: 'bg-red-100 text-[#B91C1C]',
  info: 'bg-blue-100 text-[#2563EB]',
  teal: 'bg-teal-100 text-[#0F766E]',
  navy: 'bg-[#14263D] text-white',
  neutral: 'bg-slate-100 text-slate-700',
};

export default function Badge({ children, tone = 'neutral', dot = false, className = '' }) {
  const dotColor =
    tone === 'success'
      ? 'bg-[#15803D]'
      : tone === 'warning'
      ? 'bg-[#D97706]'
      : tone === 'danger'
      ? 'bg-[#B91C1C]'
      : tone === 'teal'
      ? 'bg-[#0F766E]'
      : tone === 'info'
      ? 'bg-[#2563EB]'
      : 'bg-slate-500';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-tight ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />}
      {children}
    </span>
  );
}
