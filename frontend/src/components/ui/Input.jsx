import React from 'react';

export function Input({
  label,
  error,
  hint,
  icon: Icon,
  className = '',
  containerClassName = '',
  id,
  ...props
}) {
  const inputId = id || props.name;
  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide mb-1.5"
        >
          {label}
          {props.required && <span className="text-[#B91C1C] ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          id={inputId}
          className={`w-full ${Icon ? 'pl-9' : 'px-3.5'} pr-3.5 py-2.5 bg-white border ${
            error ? 'border-[#B91C1C] focus:ring-[#B91C1C]' : 'border-[#E2E8F0] focus:ring-[#2563EB]'
          } rounded-interactive text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition disabled:bg-slate-50 disabled:text-slate-500 ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-[11px] text-[#B91C1C] font-medium mt-1">{error}</p>}
      {!error && hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

export function Select({
  label,
  error,
  hint,
  options = [],
  children,
  className = '',
  containerClassName = '',
  id,
  ...props
}) {
  const selectId = id || props.name;
  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide mb-1.5"
        >
          {label}
          {props.required && <span className="text-[#B91C1C] ml-0.5">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full px-3.5 py-2.5 bg-white border ${
          error ? 'border-[#B91C1C] focus:ring-[#B91C1C]' : 'border-[#E2E8F0] focus:ring-[#2563EB]'
        } rounded-interactive text-xs text-slate-800 focus:outline-none focus:ring-2 transition disabled:bg-slate-50 ${className}`}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error && <p className="text-[11px] text-[#B91C1C] font-medium mt-1">{error}</p>}
      {!error && hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  className = '',
  containerClassName = '',
  id,
  rows = 3,
  ...props
}) {
  const textareaId = id || props.name;
  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide mb-1.5"
        >
          {label}
          {props.required && <span className="text-[#B91C1C] ml-0.5">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full px-3.5 py-2.5 bg-white border ${
          error ? 'border-[#B91C1C] focus:ring-[#B91C1C]' : 'border-[#E2E8F0] focus:ring-[#2563EB]'
        } rounded-interactive text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${className}`}
        {...props}
      />
      {error && <p className="text-[11px] text-[#B91C1C] font-medium mt-1">{error}</p>}
      {!error && hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}
