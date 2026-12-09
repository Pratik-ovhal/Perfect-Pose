interface RateLimitToastProps {
  visible: boolean;
  onDismiss: () => void;
}

/**
 * Dismissible rate-limit notification toast matching design/rate_limit_toast/code.html.
 */
export function RateLimitToast({ visible, onDismiss }: RateLimitToastProps) {
  if (!visible) return null;

  return (
    <div className="px-gutter-md">
      <div
        role="status"
        aria-live="polite"
        className="w-full rounded-lg bg-surface text-on-surface border border-outline p-gutter-md flex items-center gap-gutter-md shadow-lg"
      >
        <span
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary-container text-primary shrink-0"
          aria-hidden="true"
        >
          <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
        </span>

        <p className="flex-1 font-body text-body-md text-on-surface text-pretty">
          Analysis is taking a break, tap Analyze now to retry
        </p>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-variant text-on-surface-variant shrink-0 transition-colors duration-state-change ease-state-change hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>
    </div>
  );
}
