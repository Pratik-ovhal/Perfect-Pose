import { useCallback, useEffect, useRef, useState } from 'react';
import { CoachingDetailsSheet } from '../components/CoachingDetailsSheet';
import { RateLimitToast } from '../components/RateLimitToast';
import { TopPrivacyBadge } from '../components/TopPrivacyBadge';
import { RateLimitError, requestCoaching } from '../lib/apiClient';
import {
  CameraAccessError,
  type CameraErrorReason,
  type FacingMode,
  captureFullResDataUrl,
  requestCameraStream,
  stopCameraStream,
} from '../lib/camera';
import { captureFrameForAnalysis, getLocalLightLabel } from '../lib/frameAnalysis';
import type {
  CapturedShot,
  CoachingResult,
  DirectionHint,
  Goal,
  LocalMetrics,
  SkillLevel,
} from '../types/coaching';

interface LiveCameraScreenProps {
  goal: Goal;
  skillLevel: SkillLevel;
  onStopAndExit: () => void;
  onCameraError: (reason: CameraErrorReason) => void;
  onCompleteCapture: (firstShot: CapturedShot, secondShot: CapturedShot) => void;
}

const GOAL_META: Record<Goal, { label: string; icon: string }> = {
  portrait: { label: 'Portrait', icon: 'person' },
  travel: { label: 'Travel', icon: 'landscape' },
  product: { label: 'Product', icon: 'category' },
  couple_group: { label: 'Couple / Group', icon: 'group' },
};

const INITIAL_COACHING: CoachingResult = {
  lighting: 'Checking the light direction across your scene...',
  composition: 'Align your subject near a rule-of-thirds line.',
  pose_tip: 'Relax and hold steady while your coach checks the frame.',
  camera_move: 'Hold steady',
  direction_hint: 'none',
  light_status: 'Checking',
  one_line_cue: 'Point camera at your subject to start coaching',
  confidence: 0.75,
};

const DIRECTION_ARROW_MAP: Record<Exclude<DirectionHint, 'none'>, { icon: string; posClass: string }> = {
  left: { icon: 'west', posClass: 'left-5 top-1/2 -translate-y-1/2' },
  right: { icon: 'east', posClass: 'right-5 top-1/2 -translate-y-1/2' },
  up: { icon: 'north', posClass: 'top-44 left-1/2 -translate-x-1/2' },
  down: { icon: 'south', posClass: 'bottom-52 left-1/2 -translate-x-1/2' },
};

const AUTO_COACH_INTERVAL_MS = 3500;
const MOTION_CHANGE_THRESHOLD = 0.04;

/**
 * Live camera viewfinder screen matching design/live_camera/code.html.
 * Stops all MediaStream tracks, timers, and in-flight requests on Back, Stop, tab hidden, unload, or unmount.
 */
export function LiveCameraScreen({
  goal,
  skillLevel,
  onStopAndExit,
  onCameraError,
  onCompleteCapture,
}: LiveCameraScreenProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevLumaRef = useRef<Float32Array | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const hasAutoAnalyzedOnceRef = useRef(false);
  const inFlightRef = useRef(false);
  const rateLimitedUntilRef = useRef(0);

  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [isStarting, setIsStarting] = useState(true);
  const [localMetrics, setLocalMetrics] = useState<LocalMetrics | null>(null);
  const [coaching, setCoaching] = useState<CoachingResult>(INITIAL_COACHING);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showRateLimitToast, setShowRateLimitToast] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [firstShot, setFirstShot] = useState<CapturedShot | null>(null);

  const cleanupCamera = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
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

  const runAnalysis = useCallback(
    async (mode: 'live' | 'detail') => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      if (inFlightRef.current && mode === 'live') return;

      const captured = captureFrameForAnalysis(
        video,
        prevLumaRef.current,
        facingMode === 'user'
      );
      if (!captured) return;

      prevLumaRef.current = captured.lumaBuffer;
      setLocalMetrics(captured.metrics);

      // Motion gate for automatic live loop (always allow the very first frame or manual "Analyze now")
      if (
        mode === 'live' &&
        hasAutoAnalyzedOnceRef.current &&
        captured.metrics.motionDiff < MOTION_CHANGE_THRESHOLD
      ) {
        return;
      }

      if (mode === 'live' && Date.now() < rateLimitedUntilRef.current) {
        return;
      }

      if (mode === 'detail') {
        abortRef.current?.abort();
        setShowRateLimitToast(false);
      }

      const controller = new AbortController();
      abortRef.current = controller;
      inFlightRef.current = true;
      setIsAnalyzing(true);

      try {
        const result = await requestCoaching({
          mode,
          goal,
          skillLevel,
          imageBase64: captured.analysisBase64,
          metrics: captured.metrics,
          signal: controller.signal,
        });
        hasAutoAnalyzedOnceRef.current = true;
        setCoaching(result);
        setShowRateLimitToast(false);
      } catch (err) {
        if (err instanceof RateLimitError) {
          rateLimitedUntilRef.current = Date.now() + err.retryAfterSec * 1000;
          setShowRateLimitToast(true);
        }
        // Keep last cached coaching visible on any error or timeout
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        inFlightRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [facingMode, goal, skillLevel]
  );

  // Local canvas metrics every 1s (free)
  useEffect(() => {
    if (isStarting) return;
    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      const captured = captureFrameForAnalysis(
        video,
        prevLumaRef.current,
        facingMode === 'user'
      );
      if (captured) {
        prevLumaRef.current = captured.lumaBuffer;
        setLocalMetrics(captured.metrics);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isStarting, facingMode]);

  // Auto Gemini coaching loop every 3.5s (motion-gated)
  useEffect(() => {
    if (isStarting) return;
    const kickoff = window.setTimeout(() => {
      void runAnalysis('live');
    }, 900);
    const intervalId = window.setInterval(() => {
      void runAnalysis('live');
    }, AUTO_COACH_INTERVAL_MS);

    return () => {
      window.clearTimeout(kickoff);
      window.clearInterval(intervalId);
    };
  }, [isStarting, runAnalysis]);

  const handleShutterTap = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    const mirror = facingMode === 'user';
    const analysis = captureFrameForAnalysis(video, prevLumaRef.current, mirror);
    if (!analysis) return;

    const fullDataUrl = captureFullResDataUrl(video, mirror) || analysis.dataUrl;
    const shot: CapturedShot = {
      dataUrl: fullDataUrl,
      analysisBase64: analysis.analysisBase64,
      metrics: analysis.metrics,
      coaching,
    };

    if (!firstShot) {
      setFirstShot(shot);
      return;
    }

    cleanupCamera();
    onCompleteCapture(firstShot, shot);
  }, [facingMode, coaching, firstShot, cleanupCamera, onCompleteCapture]);

  const goalMeta = GOAL_META[goal];
  const localLight = getLocalLightLabel(localMetrics);
  const statusLabel =
    coaching.light_status && coaching.light_status !== 'Checking'
      ? `Light: ${coaching.light_status}`
      : localLight.label;
  const isWarnLight =
    statusLabel.toLowerCase().includes('backlit') ||
    statusLabel.toLowerCase().includes('low') ||
    localLight.tone === 'warn';

  const arrowConfig =
    coaching.direction_hint !== 'none'
      ? DIRECTION_ARROW_MAP[coaching.direction_hint]
      : null;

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

        {/* Subtle Direction Arrow Overlay */}
        {arrowConfig && (
          <div
            className={`pointer-events-none absolute z-10 flex items-center gap-gutter-xs ${arrowConfig.posClass}`}
            aria-hidden="true"
          >
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary text-on-primary shadow-md">
              <span className="material-symbols-outlined text-[24px]">{arrowConfig.icon}</span>
            </span>
          </div>
        )}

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

          {/* Prominent Floating Coaching Cue Pill (cached response stays visible while next loads) */}
          <div className="flex justify-center">
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-full bg-surface border border-primary text-on-surface shadow-lg max-w-full"
            >
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0" aria-hidden="true">
                wb_sunny
              </span>
              <span className="font-headline text-label-lg text-on-surface truncate">
                {coaching.one_line_cue}
              </span>
            </div>
          </div>

          {/* Rate Limit Toast */}
          <RateLimitToast
            visible={showRateLimitToast}
            onDismiss={() => setShowRateLimitToast(false)}
          />

          {/* First Shot Saved Pill */}
          {firstShot && (
            <div className="flex justify-center">
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container border border-primary font-label text-label-sm"
              >
                <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">
                  check_circle
                </span>
                <span>First shot saved. Retake when ready.</span>
              </span>
            </div>
          )}
        </div>

        {/* First Shot Corner Thumbnail + Retake */}
        {firstShot && (
          <div className="absolute left-gutter-md bottom-56 z-20 flex flex-col items-start gap-1">
            <div className="relative w-16 h-20 rounded-md overflow-hidden border-2 border-primary bg-surface shadow-lg">
              <img
                src={firstShot.dataUrl}
                alt="First shot thumbnail"
                className="w-full h-full object-cover"
              />
            </div>
            <button
              type="button"
              onClick={() => setFirstShot(null)}
              className="px-2 py-1 rounded-full bg-surface/95 text-on-surface border border-outline font-label text-label-sm hover:bg-surface-variant"
            >
              Retake first shot
            </button>
          </div>
        )}

        {/* Bottom Camera Controls & Details Handle */}
        <div className="relative z-20 flex flex-col gap-gutter-md mt-auto">
          {/* Live Status Chip */}
          <div className="flex justify-center px-gutter-md">
            <span
              role="status"
              className="inline-flex items-center gap-gutter-sm px-3.5 py-1.5 rounded-full bg-surface text-on-surface border border-outline font-label text-label-md"
            >
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${
                  isWarnLight ? 'bg-secondary' : 'bg-success'
                }`}
                aria-hidden="true"
              />
              <span>{statusLabel}</span>
              {localMetrics && (
                <span className="text-on-surface-variant text-label-sm tabular-nums">
                  · Tilt {localMetrics.horizonTiltDeg > 0 ? '+' : ''}
                  {localMetrics.horizonTiltDeg}°
                </span>
              )}
            </span>
          </div>

          {/* Shutter & Side Controls */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-gutter-sm px-gutter-md">
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => void runAnalysis('detail')}
                disabled={isStarting}
                className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3.5 py-2.5 rounded-full bg-surface text-on-surface border border-outline font-label text-label-md shrink-0 transition-colors duration-state-change ease-state-change hover:bg-surface-variant disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  className={`material-symbols-outlined text-primary text-[18px] ${
                    isAnalyzing ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                >
                  {isAnalyzing ? 'progress_activity' : 'auto_awesome'}
                </span>
                <span>{isAnalyzing ? 'Checking...' : 'Analyze now'}</span>
              </button>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleShutterTap}
                disabled={isStarting}
                aria-label={firstShot ? 'Take second photo for comparison' : 'Take first photo'}
                className="w-[72px] h-[72px] rounded-full border-4 border-primary p-1 flex items-center justify-center bg-transparent transition-transform duration-state-change ease-state-change active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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

          {/* Slide-Up Handle: Details */}
          <button
            type="button"
            aria-expanded={isDetailsOpen}
            onClick={() => setIsDetailsOpen(true)}
            className="w-full rounded-t-lg bg-surface border-t border-outline px-gutter-lg py-3 flex flex-col items-center gap-1 transition-colors duration-state-change ease-state-change hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="w-10 h-1 rounded-full bg-on-surface-variant/40" aria-hidden="true" />
            <span className="inline-flex items-center gap-1 text-on-surface font-label text-label-md">
              <span>Details</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                keyboard_arrow_up
              </span>
            </span>
          </button>
        </div>
      </main>

      <CoachingDetailsSheet
        open={isDetailsOpen}
        coaching={coaching}
        onClose={() => setIsDetailsOpen(false)}
      />
    </div>
  );
}
