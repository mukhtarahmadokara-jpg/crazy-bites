import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Toast: React.FC = () => {
  const { toast } = useStore();
  if (!toast) return null;

  const icon =
    toast.tone === 'success' ? (
      <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
    ) : toast.tone === 'error' ? (
      <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0" />
    ) : (
      <Info className="w-4 h-4 text-slate-300 shrink-0" />
    );

  return (
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-medium shadow-xl flex items-center gap-2.5 whitespace-nowrap animate-fade-rise pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {icon}
      <span>{toast.message}</span>
    </div>
  );
};
