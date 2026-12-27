import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X, type LucideIcon } from "lucide-react";

interface PageHeaderProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-1 max-w-2xl">
        <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 leading-tight">
          {title}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
      </div>
      {action ? <div className="shrink-0 flex flex-wrap items-center gap-2.5">{action}</div> : null}
    </div>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white text-center mx-auto ${
        compact ? "px-6 py-10" : "px-6 py-16 max-w-2xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      }`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>
      <h2 className={`mt-4 font-display font-bold text-slate-900 ${compact ? "text-base" : "text-xl"}`}>
        {title}
      </h2>
      <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

interface NoticeBannerProps {
  variant: "error" | "success" | "info";
  message: string;
  onDismiss?: () => void;
}

export function NoticeBanner({ variant, message, onDismiss }: NoticeBannerProps) {
  const styles =
    variant === "error"
      ? "border-rose-200 bg-rose-50 text-rose-900"
      : variant === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-indigo-200 bg-indigo-50/80 text-slate-800";

  const iconColor =
    variant === "error"
      ? "text-rose-600"
      : variant === "success"
      ? "text-emerald-600"
      : "text-indigo-600";

  const Icon =
    variant === "error"
      ? AlertCircle
      : variant === "success"
      ? CheckCircle2
      : Info;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${styles}`}
    >
      <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
      <span className="flex-1 min-w-0">{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-0.5 rounded-md opacity-70 hover:opacity-100 transition-opacity shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

interface AnalysisLoadingCardProps {
  title: string;
  subtitle: string;
}

export function AnalysisLoadingCard({ title, subtitle }: AnalysisLoadingCardProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="h-3 w-3/4 rounded-full bg-slate-100" />
        <div className="h-3 w-full rounded-full bg-slate-100" />
        <div className="h-3 w-5/6 rounded-full bg-slate-100" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
          <div className="h-16 rounded-xl bg-slate-50 border border-slate-100" />
          <div className="h-16 rounded-xl bg-slate-50 border border-slate-100" />
        </div>
      </div>
    </div>
  );
}

interface ScoreRingProps {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function ScoreRing({
  score,
  max = 100,
  size = 104,
  strokeWidth = 8,
  label,
}: ScoreRingProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.max(0, Math.min(safeMax, score));
  const ratio = clamped / safeMax;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);

  const strokeColor =
    ratio >= 0.8
      ? "#059669"
      : ratio >= 0.65
      ? "#4f46e5"
      : ratio >= 0.45
      ? "#d97706"
      : "#e11d48";

  const displayValue = max === 10 ? clamped.toFixed(1) : `${Math.round(clamped)}`;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold text-slate-900 tabular-nums leading-none">
          {displayValue}
        </span>
        <span className="mt-1 text-[10.5px] font-medium text-slate-500 tabular-nums">
          {label ?? `/ ${max}`}
        </span>
      </div>
    </div>
  );
}
