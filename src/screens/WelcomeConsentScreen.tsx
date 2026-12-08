import { useState } from 'react';
import { HowItWorksSheet } from '../components/HowItWorksSheet';
import { TopPrivacyBadge } from '../components/TopPrivacyBadge';

interface WelcomeConsentScreenProps {
  onAccept: () => void;
}

/**
 * Explicit camera consent screen shown before any camera access.
 * Matches design/welcome_and_consent/code.html.
 */
export function WelcomeConsentScreen({ onAccept }: WelcomeConsentScreenProps) {
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);

  return (
    <>
      <main className="min-h-screen w-full flex flex-col items-center justify-between px-page-margin py-gutter-xl">
        <div className="w-full max-w-md flex-1 flex flex-col justify-between gap-gutter-xl">
          {/* Top Brand Header */}
          <header className="flex items-center justify-between pt-gutter-sm">
            <div className="inline-flex items-center gap-gutter-sm">
              <span
                className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface border border-outline text-primary"
                aria-hidden="true"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 8V6a2 2 0 0 1 2-2h2" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h2" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                  <path d="M16 20h2a2 2 0 0 0 2-2v-2" />
                  <circle cx="12" cy="12" r="3.5" />
                </svg>
              </span>
              <span className="font-headline text-title-lg text-on-background tracking-tight">
                PerfectPose
              </span>
            </div>
          </header>

          {/* Hero & Privacy Assurance */}
          <section className="flex flex-col gap-gutter-lg my-auto py-gutter-md">
            <div className="flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-background text-balance">
                Take better photos, live.
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant text-pretty">
                Real-time tips on light, framing and pose.
              </p>
            </div>

            {/* Privacy Card */}
            <article
              aria-label="Privacy commitments"
              className="w-full rounded-lg bg-surface text-on-surface border border-outline p-gutter-lg flex flex-col gap-gutter-md"
            >
              <ul className="flex flex-col gap-gutter-md">
                <li className="flex items-start gap-gutter-md">
                  <span
                    className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-success-container text-success shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  </span>
                  <span className="font-body text-body-md text-on-surface text-pretty">
                    Camera is used only while you&apos;re on this screen
                  </span>
                </li>

                <li className="flex items-start gap-gutter-md">
                  <span
                    className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-success-container text-success shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  </span>
                  <span className="font-body text-body-md text-on-surface text-pretty">
                    Photos are processed, never saved
                  </span>
                </li>

                <li className="flex items-start gap-gutter-md">
                  <span
                    className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-success-container text-success shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  </span>
                  <span className="font-body text-body-md text-on-surface text-pretty">
                    We never rate your looks, only light and framing
                  </span>
                </li>
              </ul>
            </article>
          </section>

          {/* Actions & Trust Badge */}
          <footer className="flex flex-col items-center gap-gutter-sm pb-gutter-xs">
            <button
              type="button"
              onClick={onAccept}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-xl py-3.5 rounded-full bg-primary text-on-primary font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                photo_camera
              </span>
              <span>Allow camera and start</span>
            </button>

            <button
              type="button"
              onClick={() => setIsHowItWorksOpen(true)}
              className="inline-flex items-center justify-center min-h-[48px] px-gutter-lg py-2.5 rounded-full bg-transparent text-on-surface-variant font-body text-body-md transition-colors duration-state-change ease-state-change hover:text-on-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>How does it work?</span>
            </button>

            <div className="pt-gutter-xs">
              <TopPrivacyBadge />
            </div>
          </footer>
        </div>
      </main>

      <HowItWorksSheet open={isHowItWorksOpen} onClose={() => setIsHowItWorksOpen(false)} />
    </>
  );
}
