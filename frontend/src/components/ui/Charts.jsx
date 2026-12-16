import React, { useState } from 'react';

/**
 * Interactive SVG Area + Bar Trend Chart using Jovix brand colors (#2563EB & #0F766E)
 */
export function TrendBarChart({ data = [], height = 180, unitPrefix = '', accent = 'blue' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value) || 0));

  const barGradient =
    accent === 'teal'
      ? 'from-[#0F766E] via-[#0F766E] to-[#2563EB]'
      : 'from-[#14263D] via-[#2563EB] to-[#0F766E]';

  return (
    <div className="w-full select-none">
      <div
        className="relative flex items-end justify-between gap-2 sm:gap-3 pt-8 pb-2 px-1"
        style={{ height }}
      >
        {/* Subtle horizontal reference lines */}
        <div className="absolute inset-x-0 top-8 bottom-8 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2].map((line) => (
            <div key={line} className="w-full border-t border-dashed border-slate-200/80" />
          ))}
        </div>

        {data.map((item, idx) => {
          const pct = Math.max(8, Math.round(((Number(item.value) || 0) / maxVal) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative z-10 flex-1 flex flex-col items-center gap-2 h-full justify-end group cursor-pointer"
            >
              {/* Floating Tooltip */}
              <div
                className={`px-2 py-0.5 rounded bg-[#14263D] text-white text-[10px] font-bold shadow-sm transition-all whitespace-nowrap ${
                  isHovered ? 'opacity-100 -translate-y-0.5' : 'opacity-80'
                }`}
              >
                {unitPrefix}
                {typeof item.value === 'number' ? item.value.toLocaleString('en-IN') : item.value}
              </div>

              <div className="w-full max-w-[44px] flex-1 bg-slate-100/90 rounded-t-lg flex items-end overflow-hidden p-0.5">
                <div
                  className={`w-full rounded-t-md bg-gradient-to-t ${barGradient} transition-all duration-300 ${
                    isHovered ? 'brightness-110 shadow-sm' : ''
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-slate-500 group-hover:text-[#14263D] transition">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Clean SVG Donut Breakdown Chart
 */
export function DonutChart({ segments = [], centerLabel, centerValue }) {
  const total = Math.max(
    1,
    segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
  );
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-32 h-32 flex-shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="14" />
          {segments.map((seg) => {
            const pct = (Number(seg.value) || 0) / total;
            const dash = pct * circumference;
            const offset = -cumulativePct * circumference;
            cumulativePct += pct;
            if (pct <= 0) return null;
            return (
              <circle
                key={seg.label}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400">{centerLabel}</span>
          <span className="text-base font-extrabold text-[#14263D]">{centerValue}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round(((Number(seg.value) || 0) / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-semibold text-slate-700 truncate">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="font-bold text-[#14263D]">{seg.displayValue ?? seg.value}</span>
                <span className="text-[11px] text-slate-400 w-9 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
