import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 end-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm shadow-lg ${
            toast.type === 'error'
              ? 'bg-[#7F1D1D] border-[#DC2626] text-white'
              : toast.type === 'success'
                ? 'bg-[#064E3B] border-[#22C55E] text-white'
                : 'bg-white dark:bg-[#111A14] border-[#D1DDD5] dark:border-[#25352A] text-[#0B140E] dark:text-[#F5F7F5]'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="opacity-80 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
