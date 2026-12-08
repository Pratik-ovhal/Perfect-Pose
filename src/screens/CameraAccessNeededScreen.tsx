import type { CameraErrorReason } from '../lib/camera';

interface CameraAccessNeededScreenProps {
  reason: CameraErrorReason;
  onBack: () => void;
  onTryAgain: () => void;
}

/**
 * Camera permission denied / insecure context fallback screen.
 * Matches design/camera_access_needed/code.html and uses extracted public/camera-access-illustration.png.
 */
export function CameraAccessNeededScreen({
  reason,
  onBack,
  onTryAgain,
}: CameraAccessNeededScreenProps) {
  const subtitle =
    reason === 'insecure'
      ? 'Camera access requires HTTPS (or localhost). Open PerfectPose on a secure connection to continue.'
      : reason === 'unavailable'
        ? 'No camera was detected or another app is using it. Close other camera apps and try again.'
        : 'PerfectPose needs your camera to give live tips on light, framing, and pose. Nothing is ever saved.';

  return (
    <main className="min-h-screen w-full flex flex-col items-center px-page-margin py-gutter-lg">
      <div className="w-full max-w-md flex-1 flex flex-col justify-between gap-gutter-lg">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface text-on-surface border border-outline transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
        </header>

        {/* Illustration & Explanation */}
        <section className="flex flex-col items-center text-center gap-gutter-md my-auto">
          <div className="w-36 h-36 rounded-lg overflow-hidden bg-surface border border-outline shrink-0">
            <img
              src="/camera-access-illustration.png"
              alt="Camera access illustration"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-background text-balance">
              Camera access needed
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
              {subtitle}
            </p>
          </div>

          {/* Browser Settings Steps Card */}
          <article
            aria-labelledby="enable-steps-title"
            className="w-full rounded-lg bg-surface text-on-surface border border-outline p-gutter-lg flex flex-col gap-gutter-md text-left"
          >
            <header>
              <h2 id="enable-steps-title" className="font-headline text-title-md text-on-surface">
                Enable in browser settings
              </h2>
            </header>

            <ul className="flex flex-col gap-gutter-md">
              <li className="flex items-start gap-gutter-md">
                <span
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-variant text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[18px]">lock</span>
                </span>
                <span className="font-body text-body-md text-on-surface-variant text-pretty">
                  Tap the lock or site settings icon in your browser address bar.
                </span>
              </li>

              <li className="flex items-start gap-gutter-md">
                <span
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-variant text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[18px]">videocam</span>
                </span>
                <span className="font-body text-body-md text-on-surface-variant text-pretty">
                  Switch the Camera permission to Allow.
                </span>
              </li>

              <li className="flex items-start gap-gutter-md">
                <span
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-success-container text-success shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                </span>
                <span className="font-body text-body-md text-on-surface-variant text-pretty">
                  Return here and tap Try again below.
                </span>
              </li>
            </ul>
          </article>
        </section>

        {/* Primary Action */}
        <footer className="flex flex-col items-center gap-gutter-sm pb-gutter-xs">
          <button
            type="button"
            onClick={onTryAgain}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-xl py-3.5 rounded-full bg-primary text-on-primary font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              refresh
            </span>
            <span>Try again</span>
          </button>
        </footer>
      </div>
    </main>
  );
}
