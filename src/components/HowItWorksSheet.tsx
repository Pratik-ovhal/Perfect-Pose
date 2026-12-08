interface HowItWorksSheetProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Progressive disclosure modal explaining how PerfectPose works.
 * Matches design/welcome_and_consent/code.html (#how-it-works-sheet).
 */
export function HowItWorksSheet({ open, onClose }: HowItWorksSheetProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-background/80 p-gutter-md"
    >
      <div className="w-full max-w-md rounded-lg bg-surface border border-outline p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 id="how-it-works-title" className="font-headline text-title-lg text-on-surface">
            How PerfectPose works
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-variant text-on-surface border border-outline transition-colors duration-state-change ease-state-change hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <ul className="flex flex-col gap-gutter-md">
          <li className="flex items-start gap-gutter-md">
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary-container text-primary shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[20px]">wb_sunny</span>
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-on-surface">Light check</span>
              <span className="font-body text-body-md text-on-surface-variant">
                Spots harsh shadows or backlighting and suggests a quick angle shift.
              </span>
            </div>
          </li>

          <li className="flex items-start gap-gutter-md">
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary-container text-primary shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[20px]">crop_free</span>
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-on-surface">Framing guides</span>
              <span className="font-body text-body-md text-on-surface-variant">
                Gently nudges headroom, horizon level, and subject balance.
              </span>
            </div>
          </li>

          <li className="flex items-start gap-gutter-md">
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-secondary-container text-secondary shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[20px]">accessibility_new</span>
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-title-md text-on-surface">Natural pose cues</span>
              <span className="font-body text-body-md text-on-surface-variant">
                Offers simple, encouraging posture tips while you frame the shot.
              </span>
            </div>
          </li>
        </ul>
      </div>
    </div>
  );
}
