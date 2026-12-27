import React, { useEffect } from 'react';
import { ShieldAlert, AlertOctagon, X } from 'lucide-react';

interface EmergencyConfirmModalProps {
  open: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const EmergencyConfirmModal: React.FC<EmergencyConfirmModalProps> = ({
  open,
  loading = false,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in motion-reduce:animate-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-rose-200 p-6 space-y-4 shadow-2xl text-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 text-rose-600">
            <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3
              id="emergency-confirm-title"
              className="text-base sm:text-lg font-extrabold text-slate-900 font-mono-num"
            >
              Confirm Emergency Plan
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-start gap-2.5">
          <AlertOctagon className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <p>Both ends will go RED and stay red until you apply another plan.</p>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Releasing from Emergency hold later requires a <strong>60 s road-clear check</strong> during which signals remain RED before transitioning to your selected plan.
        </p>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md transition cursor-pointer disabled:opacity-60"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{loading ? 'Sending...' : 'Apply Emergency Plan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

