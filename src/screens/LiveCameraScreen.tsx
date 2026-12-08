import { useCallback, useEffect, useRef, useState } from 'react';
import { TopPrivacyBadge } from '../components/TopPrivacyBadge';
import {
  CameraAccessError,
  type CameraErrorReason,
  type FacingMode,
  requestCameraStream,
  stopCameraStream,
} from '../lib/camera';
import type { Goal, SkillLevel } from '../types/coaching';

interface LiveCameraScreenProps {
  goal: Goal;
  skillLevel: SkillLevel;
  onStopAndExit: () => void;
  onCameraError: (reason: CameraErrorReason) => void;
}

const GOAL_META: Record<Goal, { label: string; icon: string }> = {
  portrait: { label: 'Portrait', icon: 'person' },
  travel: { label: 'Travel', icon: 'landscape' },
  product: { label: 'Product', icon: 'category' },
  couple_group: { label: 'Couple / Group', icon: 'group' },
};

/**
 * Live camera viewfinder screen matching design/live_camera/code.html.
 * Stops all MediaStream tracks on Back, Stop camera button, tab hidden, page unload, and unmount.
 */
export function LiveCameraScreen({
  goal,
  skillLevel,
  onStopAndExit,
  onCameraError,
}: LiveCameraScreenProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [isStarting, setIsStarting] = useState(true);

  const cleanupCamera = useCallback(() => {
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleStopAndExit = useCallback(() => {
    cleanupCamera();
    onStopAndExit();
  }, [cleanupCamera, onStopAndExit]);

  // Start camera stream whenever facingMode changes
  useEffect(() => {
    let cancelled = false;
    setIsStarting(true);

    requestCameraStream(facingMode)
      .then((stream) => {
        if (cancelled) {
          stopCameraStream(stream);
          return;
        }
        cleanupCamera();
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsStarting(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setIsStarting(false);
        const reason: CameraErrorReason =
          err instanceof CameraAccessError ? err.reason : 'unavailable';
        onCameraError(reason);
      });

    return () => {
      cancelled = true;
      cleanupCamera();
    };
  }, [facingMode, cleanupCamera, onCameraError]);

  // Stop camera automatically on tab hidden or page unload
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        handleStopAndExit();
      }
    };
    const handleUnload = () => {
      cleanupCamera();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [cleanupCamera, handleStopAndExit]);

  const goalMeta = GOAL_META[goal];

  return (
    <div className="min-h-screen w-full flex justify-center bg-background">
      <main className="relative w-full max-w-md min-h-screen overflow-hidden flex flex-col justify-between bg-background">
        {/* Live Camera Video */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover object-center ${
            facingMode === 'user' ? 'scale-x-[-1]' : ''
          }`}
        />

        {/* Loading indicator before stream attaches */}
        {isStarting && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80">
            <span className="px-gutter-md py-2 rounded-full bg-surface border border-outline font-label text-label-md text-on-surface">
              Starting camera...
            </span>
          </div>
        )}

        {/* Top & Bottom Readability Scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-background/85 via-background/40 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-background/95 via-background/60 to-transparent" />

        {/* Subtle Rule-of-Thirds Grid Overlay */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute inset-y-0 left-1/3 w-px bg-on-background/20" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-on-background/20" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-on-background/20" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-on-background/20" />
        </div>

        {/* Top Bar & Floating Coaching Cue */}
        <div className="relative z-20 flex flex-col gap-gutter-md px-gutter-md pt-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-xs flex-wrap">
            {/* Back Arrow */}
            <button
              type="button"
              onClick={handleStopAndExit}
              aria-label="Go back and stop camera"
              className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface text-on-surface border border-outline shrink-0 transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                arrow_back
              </span>
            </button>

            {/* Goal Chip */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface text-on-surface border border-outline font-label text-label-md shrink-0">
              <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">
                {goalMeta.icon}
              </span>
              <span>{goalMeta.label}</span>
            </span>

            {/* Right group: Privacy Badge + Explicit Stop Camera button */}
            <div className="flex items-center gap-gutter-xs shrink-0">
              <TopPrivacyBadge compact />
              <button
                type="button"
                onClick={handleStopAndExit}
                aria-label="Stop camera"
                title="Stop camera"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-secondary-container text-secondary border border-secondary/40 font-label text-label-sm shrink-0 transition-colors duration-state-change ease-state-change hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  videocam_off
                </span>
                <span>Stop</span>
              </button>
            </div>
          </header>

          {/* Placeholder Floating Coaching Cue Pill (wired to Gemini in Task 6) */}
          <div className="flex justify-center">
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-full bg-surface border border-primary text-on-surface shadow-lg"
            >
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0" aria-hidden="true">
                wb_sunny
              </span>
              <span className="font-headline text-label-lg text-on-surface">
                Camera ready ({skillLevel} mode)
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Camera Controls */}
        <div className="relative z-20 flex flex-col gap-gutter-md mt-auto pb-gutter-lg">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-gutter-sm px-gutter-md">
            <div className="flex justify-start">
              <button
                type="button"
                disabled
                className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3.5 py-2.5 rounded-full bg-surface/70 text-on-surface-variant border border-outline font-label text-label-md shrink-0 cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Analyze now</span>
              </button>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                aria-label="Take photo"
                className="w-[72px] h-[72px] rounded-full border-4 border-primary p-1 flex items-center justify-center bg-transparent transition-transform duration-state-change ease-state-change active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span className="w-full h-full rounded-full bg-on-background block" />
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                aria-label="Flip camera"
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface text-on-surface border border-outline transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  cameraswitch
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
