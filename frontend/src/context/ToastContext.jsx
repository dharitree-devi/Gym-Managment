import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: {
    container: 'bg-white border-l-4 border-[#15803D] text-slate-800',
    icon: CheckCircle2,
    iconColor: 'text-[#15803D]',
  },
  warning: {
    container: 'bg-white border-l-4 border-[#D97706] text-slate-800',
    icon: AlertTriangle,
    iconColor: 'text-[#D97706]',
  },
  error: {
    container: 'bg-white border-l-4 border-[#B91C1C] text-slate-800',
    icon: XCircle,
    iconColor: 'text-[#B91C1C]',
  },
  info: {
    container: 'bg-white border-l-4 border-[#2563EB] text-slate-800',
    icon: Info,
    iconColor: 'text-[#2563EB]',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (message, title = 'Success') => addToast({ title, message, type: 'success' }),
    warning: (message, title = 'Warning') => addToast({ title, message, type: 'warning' }),
    error: (message, title = 'Error') => addToast({ title, message, type: 'error' }),
    info: (message, title = 'Info') => addToast({ title, message, type: 'info' }),
  };

  return (
    <ToastContext.Provider value={{ toast, addToast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const style = STYLES[item.type] || STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-card shadow-lg border border-[#E2E8F0] transition-all ${style.container}`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${style.iconColor}`} />
              <div className="flex-1 min-w-0">
                {item.title && <p className="text-xs font-bold text-[#14263D]">{item.title}</p>}
                {item.message && <p className="text-xs text-slate-600 mt-0.5 break-words">{item.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx.toast;
}
