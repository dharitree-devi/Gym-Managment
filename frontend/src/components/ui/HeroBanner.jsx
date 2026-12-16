import React from 'react';

export default function HeroBanner({
  imageSrc = '/images/gym-hero-banner.jpg',
  imageAlt = 'Gym facility',
  badge,
  title,
  subtitle,
  logoUrl,
  logoFallback,
  actions,
  meta,
  compact = false,
}) {
  return (
    <div
      className={`relative rounded-card overflow-hidden border border-[#E2E8F0] shadow-sm bg-[#14263D] ${
        compact ? 'min-h-[136px]' : 'min-h-[168px]'
      } flex items-center`}
    >
      {/* Background real photography */}
      <img
        src={imageSrc}
        alt={imageAlt}
        className="absolute inset-0 w-full h-full object-cover object-center opacity-45 scale-[1.01]"
      />
      {/* Deep navy-to-teal readability scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#14263D] via-[#14263D]/90 to-[#0F766E]/60" />

      <div className="relative z-10 w-full px-6 py-5 sm:px-8 sm:py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {(logoUrl || logoFallback) && (
            <div className="flex-shrink-0">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={title}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-card object-cover border-2 border-white/25 bg-white shadow-md"
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-card bg-gradient-to-br from-[#2563EB] to-[#0F766E] border border-white/20 text-white flex items-center justify-center font-extrabold text-lg shadow-md">
                  {logoFallback}
                </div>
              )}
            </div>
          )}

          <div className="min-w-0 space-y-1.5">
            {badge && <div>{badge}</div>}
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-[13px] text-slate-200 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
            {meta && <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] text-teal-200 font-medium">{meta}</div>}
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
