import { useEffect, useState } from 'react';
import { requestComparison } from '../lib/apiClient';
import type { CapturedShot, CompareResult, Goal, LocalMetrics, SkillLevel } from '../types/coaching';

interface BeforeAfterScreenProps {
  goal: Goal;
  skillLevel: SkillLevel;
  firstShot: CapturedShot;
  secondShot: CapturedShot;
  onBack: () => void;
  onTryAnother: () => void;
}

const GOAL_META: Record<Goal, { label: string; icon: string }> = {
  portrait: { label: 'Portrait', icon: 'person' },
  travel: { label: 'Travel', icon: 'landscape' },
  product: { label: 'Product', icon: 'category' },
  couple_group: { label: 'Couple / Group', icon: 'group' },
};

function computeLocalCompareFallback(before: LocalMetrics, after: LocalMetrics): CompareResult {
  const improved: string[] = [];

  if (before.isBacklit && !after.isBacklit) {
    improved.push('Reduced backlighting on subject');
  } else if (after.backlightScore + 0.1 < before.backlightScore) {
    improved.push('Better light balance');
  }

  if (Math.abs(before.horizonTiltDeg) - Math.abs(after.horizonTiltDeg) >= 1.5) {
    improved.push('More level horizon');
  }

  const beforeDist = Math.hypot(before.subjectOffset.dx, before.subjectOffset.dy);
  const afterDist = Math.hypot(after.subjectOffset.dx, after.subjectOffset.dy);
  if (beforeDist - afterDist >= 0.05) {
    improved.push('More centered subject framing');
  }

  const overall: CompareResult['overall'] = improved.length > 0 ? 'better' : 'similar';
  if (improved.length === 0) {
    improved.push('Measurements are similar between both shots');
  }

  return {
    improved: improved.slice(0, 3),
    still_to_try: ['Try shifting slightly toward softer front light for your next shot'],
    overall,
    source: 'measurements',
  };
}

function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Before & After comparison screen matching design/before_and_after/code.html.
 * Images stay in memory only and "Save to my device" downloads locally without uploading.
 */
export function BeforeAfterScreen({
  goal,
  skillLevel,
  firstShot,
  secondShot,
  onBack,
  onTryAnother,
}: BeforeAfterScreenProps) {
  const [compare, setCompare] = useState<CompareResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);

    requestComparison({
      goal,
      skillLevel,
      beforeImageBase64: firstShot.analysisBase64,
      afterImageBase64: secondShot.analysisBase64,
      beforeMetrics: firstShot.metrics,
      afterMetrics: secondShot.metrics,
      beforeCoaching: firstShot.coaching,
      afterCoaching: secondShot.coaching,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setCompare(res);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCompare(computeLocalCompareFallback(firstShot.metrics, secondShot.metrics));
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [goal, skillLevel, firstShot, secondShot]);

  const handleSaveToDevice = () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    triggerDownload(firstShot.dataUrl, `perfectpose-first-${stamp}.jpg`);
    window.setTimeout(() => {
      triggerDownload(secondShot.dataUrl, `perfectpose-after-${stamp}.jpg`);
    }, 200);
    setIsSaved(true);
  };

  const goalMeta = GOAL_META[goal];

  return (
    <main className="min-h-screen w-full flex flex-col items-center px-page-margin py-gutter-lg">
      <div className="w-full max-w-md flex-1 flex flex-col justify-between gap-gutter-lg">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface text-on-surface border border-outline shrink-0 transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <h1 className="font-headline text-title-lg text-on-background">Before &amp; After</h1>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface text-on-surface border border-outline font-label text-label-md shrink-0">
            <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">
              {goalMeta.icon}
            </span>
            <span>{goalMeta.label}</span>
          </span>
        </header>

        {/* Side-by-Side Comparison */}
        <section aria-label="Photo comparison" className="grid grid-cols-2 gap-gutter-sm">
          {/* First shot */}
          <figure className="relative aspect-[3/4] rounded-lg overflow-hidden bg-surface border border-outline">
            <img
              src={firstShot.dataUrl}
              alt="First shot before coaching"
              className="w-full h-full object-cover object-center"
            />
            <figcaption className="absolute inset-x-0 bottom-0 p-gutter-sm bg-gradient-to-t from-background/90 via-background/40 to-transparent">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface text-on-surface border border-outline font-label text-label-sm">
                First shot
              </span>
            </figcaption>
          </figure>

          {/* After coaching */}
          <figure className="relative aspect-[3/4] rounded-lg overflow-hidden bg-surface border-2 border-primary">
            <img
              src={secondShot.dataUrl}
              alt="After coaching"
              className="w-full h-full object-cover object-center"
            />
            <figcaption className="absolute inset-x-0 bottom-0 p-gutter-sm bg-gradient-to-t from-background/90 via-background/40 to-transparent">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-on-primary font-label text-label-sm">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>After coaching</span>
              </span>
            </figcaption>
          </figure>
        </section>

        {/* What Improved Card */}
        <article
          aria-labelledby="what-improved-title"
          className="w-full rounded-lg bg-surface text-on-surface border border-outline p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 id="what-improved-title" className="font-headline text-title-md text-on-surface">
              What improved
            </h2>
            {compare?.source === 'measurements' && (
              <span className="px-2.5 py-0.5 rounded-full bg-surface-variant text-on-surface-variant border border-outline font-label text-label-sm">
                Based on measurements
              </span>
            )}
          </header>

          {isLoading ? (
            <p className="font-body text-body-md text-on-surface-variant">
              Comparing lighting, framing, and pose between your two shots...
            </p>
          ) : (
            <>
              <ul className="flex flex-col gap-gutter-sm">
                {(compare?.improved || []).map((item, idx) => (
                  <li key={idx} className="flex items-center gap-gutter-md">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full shrink-0 ${
                        compare?.overall === 'worse'
                          ? 'bg-secondary-container text-secondary'
                          : 'bg-success-container text-success'
                      }`}
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {compare?.overall === 'worse' ? 'info' : 'check'}
                      </span>
                    </span>
                    <span className="font-body text-body-md text-on-surface">{item}</span>
                  </li>
                ))}
              </ul>

              {compare?.still_to_try?.[0] && (
                <p className="pt-gutter-xs border-t border-outline font-body text-label-md text-on-surface-variant">
                  <strong className="text-primary font-semibold">Next try:</strong>{' '}
                  {compare.still_to_try[0]}
                </p>
              )}
            </>
          )}
        </article>

        {/* Actions & Privacy Note */}
        <footer className="flex flex-col items-center gap-gutter-sm pb-gutter-xs">
          <button
            type="button"
            onClick={handleSaveToDevice}
            className={`w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-xl py-3.5 rounded-full font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
              isSaved ? 'bg-success text-on-success' : 'bg-primary text-on-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {isSaved ? 'check_circle' : 'save_alt'}
            </span>
            <span>{isSaved ? 'Saved to your device' : 'Save to my device'}</span>
          </button>

          <button
            type="button"
            onClick={onTryAnother}
            className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-xl py-3 rounded-full bg-surface text-on-surface border border-outline font-headline text-label-lg transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>Try another shot</span>
          </button>

          <p className="inline-flex items-center gap-1.5 pt-gutter-xs text-on-surface-variant font-label text-label-md">
            <span className="material-symbols-outlined text-success text-[16px]" aria-hidden="true">
              verified_user
            </span>
            <span>Photos stay on your device only.</span>
          </p>
        </footer>
      </div>
    </main>
  );
}
