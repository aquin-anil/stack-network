import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw, Trash2 } from 'lucide-react';

export type SemanticTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const TONE_DOT: Record<SemanticTone, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-cyan-400',
  neutral: 'bg-slate-500',
};

const TONE_TEXT: Record<SemanticTone, string> = {
  success: 'text-emerald-400',
  warning: 'text-amber-400',
  danger: 'text-rose-400',
  info: 'text-cyan-400',
  neutral: 'text-[#94A3B8]',
};

export function toneForModeStatus(status: string): SemanticTone {
  if (status === 'Online' || status === 'Live' || status === 'Active' || status === 'Resolved') {
    return 'success';
  }
  if (status === 'Maintenance' || status === 'In Progress' || status === 'Upcoming') {
    return 'warning';
  }
  if (status === 'Offline' || status === 'Suspended') {
    return 'danger';
  }
  if (status === 'Open') return 'info';
  return 'neutral';
}

export const StatusIndicator: React.FC<{
  label: string;
  tone?: SemanticTone;
  className?: string;
}> = ({ label, tone, className = '' }) => {
  const resolved = tone ?? toneForModeStatus(label);
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium ${TONE_TEXT[resolved]} ${className}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full shrink-0 ${TONE_DOT[resolved]}`} />
      <span>{label}</span>
    </span>
  );
};

export const CopyValueButton: React.FC<{
  value: string;
  label?: string;
  copiedLabel?: string;
  onCopySuccess?: (val: string) => void;
  className?: string;
}> = ({ value, label = 'Copy', copiedLabel = 'Copied', onCopySuccess, className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard fallback still notifies caller cleanly
    }
    setCopied(true);
    onCopySuccess?.(value);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] rounded ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-emerald-400">{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/70 px-6 py-10 text-center space-y-3">
    <p className="font-display text-base font-semibold text-[#F8FAFC]">{title}</p>
    <p className="mx-auto max-w-md text-sm text-[#94A3B8]">{description}</p>
    {actionLabel && onAction && (
      <div className="pt-1">
        <button
          type="button"
          onClick={onAction}
          style={{ backgroundColor: 'var(--sc-primary)' }}
          className="inline-flex items-center justify-center rounded-md px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
        >
          {actionLabel}
        </button>
      </div>
    )}
  </div>
);

export const ErrorNotice: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-xs text-rose-200"
  >
    <div className="flex items-center gap-2.5">
      <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
      <span>{message}</span>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded border border-rose-400/30 px-3 py-1.5 font-semibold text-rose-100 hover:bg-rose-500/10 self-start sm:self-auto cursor-pointer"
      >
        <RefreshCw className="h-3 w-3" />
        Retry
      </button>
    )}
  </div>
);

export const PageSkeleton: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8" aria-busy="true" aria-label="Loading page content">
    <div className="space-y-3">
      <div className="h-8 w-56 rounded bg-white/[0.06]" />
      <div className="h-4 w-96 max-w-full rounded bg-white/[0.04]" />
    </div>
    <div className="h-px bg-white/[0.08]" />
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <div className="h-44 rounded-lg border border-white/[0.08] bg-white/[0.02]" />
      <div className="h-44 rounded-lg border border-white/[0.08] bg-white/[0.02]" />
      <div className="h-44 rounded-lg border border-white/[0.08] bg-white/[0.02]" />
    </div>
  </div>
);

export const TableRowsSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[var(--sc-secondary)]/50" aria-busy="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center justify-between px-5 py-3.5">
        <div className="h-4 w-40 rounded bg-white/[0.06]" />
        <div className="h-4 w-24 rounded bg-white/[0.04]" />
      </div>
    ))}
  </div>
);

export const ConfirmDeleteButton: React.FC<{
  label: string;
  onConfirm: () => Promise<unknown> | void;
}> = ({ label, onConfirm }) => {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            void onConfirm();
          }}
          className="rounded border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
        >
          Confirm
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded border border-white/10 px-2 py-1 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => setConfirming(true)}
      className="p-1.5 rounded text-rose-400 hover:bg-rose-500/10 cursor-pointer"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
};
