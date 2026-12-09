import type {
  CoachingResult,
  CompareResult,
  Goal,
  LocalMetrics,
  SkillLevel,
} from '../types/coaching';

export class RateLimitError extends Error {
  readonly retryAfterSec: number;

  constructor(message: string, retryAfterSec = 15) {
    super(message);
    this.name = 'RateLimitError';
    this.retryAfterSec = retryAfterSec;
  }
}

function createTimeoutSignal(parentSignal?: AbortSignal, timeoutMs = 12000): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) controller.abort();
    else parentSignal.addEventListener('abort', onParentAbort, { once: true });
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      parentSignal?.removeEventListener('abort', onParentAbort);
    },
  };
}

export async function requestCoaching(params: {
  mode: 'live' | 'detail';
  goal: Goal;
  skillLevel: SkillLevel;
  imageBase64: string;
  metrics: LocalMetrics;
  signal?: AbortSignal;
}): Promise<CoachingResult> {
  const { signal, cleanup } = createTimeoutSignal(params.signal, 12000);
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        mode: params.mode,
        goal: params.goal,
        skill_level: params.skillLevel,
        imageBase64: params.imageBase64,
        metrics: params.metrics,
      }),
    });

    if (res.status === 429) {
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        retryAfterSec?: number;
      };
      throw new RateLimitError(
        data.error || 'Analysis is taking a break, tap Analyze now to retry',
        data.retryAfterSec || 15
      );
    }

    if (!res.ok) {
      throw new Error('Analysis temporarily unavailable');
    }

    return (await res.json()) as CoachingResult;
  } finally {
    cleanup();
  }
}

export async function requestComparison(params: {
  goal: Goal;
  skillLevel: SkillLevel;
  beforeImageBase64: string;
  afterImageBase64: string;
  beforeMetrics: LocalMetrics;
  afterMetrics: LocalMetrics;
  beforeCoaching: CoachingResult;
  afterCoaching: CoachingResult;
  signal?: AbortSignal;
}): Promise<CompareResult> {
  const { signal, cleanup } = createTimeoutSignal(params.signal, 15000);
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        mode: 'compare',
        goal: params.goal,
        skill_level: params.skillLevel,
        beforeImageBase64: params.beforeImageBase64,
        afterImageBase64: params.afterImageBase64,
        beforeMetrics: params.beforeMetrics,
        afterMetrics: params.afterMetrics,
        beforeCoaching: params.beforeCoaching,
        afterCoaching: params.afterCoaching,
      }),
    });

    if (!res.ok) {
      throw new Error('Comparison unavailable');
    }

    return (await res.json()) as CompareResult;
  } finally {
    cleanup();
  }
}
