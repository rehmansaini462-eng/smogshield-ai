import { AlertTriangle, RefreshCw } from "lucide-react";

interface StatusBannerProps {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function StatusBanner({
  title,
  message,
  onRetry,
  retryLabel = "Try again",
}: StatusBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-rose-100 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-semibold text-rose-200">{title}</h2>
          <p className="mt-1 text-sm text-rose-200/80">{message}</p>
        </div>
      </div>

      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-sm font-medium text-rose-100 transition-colors hover:bg-rose-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
