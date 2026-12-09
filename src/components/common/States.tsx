import { AlertCircle, DatabaseZap, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({
  label = 'Loading groundwater analytics...',
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`bg-white/92 backdrop-blur-md border border-[#CEE1EB] rounded-2xl card-soft-shadow flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-14 px-6'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2.5 border-[#1B8E99] border-t-transparent mb-3" />
      <p className="text-sm font-semibold text-[#142836]">{label}</p>
      <p className="text-xs text-[#5E7483] mt-0.5">
        Retrieving station observations and hydrological summaries
      </p>
    </div>
  );
}

export function EmptyState({
  title = 'No matching records found',
  description = 'Try widening the selected date range or resetting location and seasonal filters.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-[#F4FAFD] via-[#F4FBF7] to-[#FAF3E6] border border-[#CBE0EA] rounded-2xl card-soft-shadow py-14 px-6 flex flex-col items-center justify-center text-center">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-bottom opacity-35"
        style={{ backgroundImage: "url('/images/subsurface-aquifer-layers.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/85 via-white/65 to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#E2F2FC] to-[#D6F2E6] border border-[#BEDDE9] flex items-center justify-center text-[#175A8C] mb-3 shadow-xs">
          <DatabaseZap className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-bold text-[#142836] font-display">{title}</h3>
        <p className="text-xs sm:text-sm text-[#455D6C] max-w-md mt-1">
          {description}
        </p>
        {actionLabel && onAction && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onAction}
            className="mt-4"
          >
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load analytics data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="bg-gradient-to-r from-[#FCEEE9] to-[#FFF6F3] border border-[#ECC0B9] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 card-soft-shadow"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-[#B84032] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold text-[#922F24]">{title}</h3>
          <p className="text-xs sm:text-sm text-[#6E271E] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Retry
        </Button>
      )}
    </div>
  );
}
