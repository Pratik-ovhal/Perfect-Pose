import type { Goal } from './config.js';
import type { LocalMetricsInput } from './prompts.js';

export interface CoachingOutput {
  lighting: string;
  composition: string;
  pose_tip: string;
  camera_move: string;
  direction_hint: 'left' | 'right' | 'up' | 'down' | 'none';
  light_status: string;
  one_line_cue: string;
  confidence: number;
}

export interface CompareOutput {
  improved: string[];
  still_to_try: string[];
  overall: 'better' | 'similar' | 'worse';
  source: 'ai' | 'measurements';
}

const VALID_DIRECTIONS = new Set(['left', 'right', 'up', 'down', 'none']);

function stripFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function buildCoachFallback(metrics: LocalMetricsInput, goal: Goal): CoachingOutput {
  const isBacklit = Boolean(metrics.isBacklit);
  const lowLight = (metrics.brightness ?? 0.5) < 0.22;
  const tilt = metrics.horizonTiltDeg ?? 0;

  const lighting = isBacklit
    ? 'Strong light is behind your subject. Step slightly to the side so light hits the front.'
    : lowLight
      ? 'Scene looks dim. Move closer to a window or brighter light source.'
      : 'Lighting looks balanced across the frame.';

  const composition =
    Math.abs(tilt) >= 3
      ? `Horizon is tilted by about ${Math.abs(tilt)}°. Level your phone before shooting.`
      : 'Keep a little breathing room above the subject and check the thirds lines.';

  const pose_tip =
    goal === 'product'
      ? 'Angle the item slightly so it catches side light without glare.'
      : 'Relax shoulders and angle slightly toward the main light source.';

  const one_line_cue = (
    isBacklit
      ? 'Move slightly aside so light hits the front'
      : lowLight
        ? 'Move toward brighter light for a clearer shot'
        : Math.abs(tilt) >= 3
          ? 'Level your horizon gently'
          : 'Framing looks steady — tap shutter when ready'
  ).slice(0, 80);

  return {
    lighting,
    composition,
    pose_tip,
    camera_move: isBacklit ? 'Step left or right' : 'Hold steady at eye level',
    direction_hint: isBacklit ? 'left' : 'none',
    light_status: isBacklit ? 'Backlit' : lowLight ? 'Low light' : 'Good',
    one_line_cue,
    confidence: 0.65,
  };
}

export function parseCoachingResponse(
  rawText: string,
  metrics: LocalMetricsInput,
  goal: Goal
): CoachingOutput {
  try {
    const parsed = JSON.parse(stripFences(rawText)) as Record<string, unknown>;
    const fallback = buildCoachFallback(metrics, goal);

    const oneLineRaw =
      typeof parsed.one_line_cue === 'string' && parsed.one_line_cue.trim()
        ? parsed.one_line_cue.trim()
        : fallback.one_line_cue;

    const dirRaw = typeof parsed.direction_hint === 'string' ? parsed.direction_hint.toLowerCase() : 'none';
    const confRaw = typeof parsed.confidence === 'number' ? parsed.confidence : fallback.confidence;

    return {
      lighting: typeof parsed.lighting === 'string' && parsed.lighting.trim() ? parsed.lighting.trim() : fallback.lighting,
      composition:
        typeof parsed.composition === 'string' && parsed.composition.trim()
          ? parsed.composition.trim()
          : fallback.composition,
      pose_tip:
        typeof parsed.pose_tip === 'string' && parsed.pose_tip.trim()
          ? parsed.pose_tip.trim()
          : fallback.pose_tip,
      camera_move:
        typeof parsed.camera_move === 'string' && parsed.camera_move.trim()
          ? parsed.camera_move.trim()
          : fallback.camera_move,
      direction_hint: VALID_DIRECTIONS.has(dirRaw)
        ? (dirRaw as CoachingOutput['direction_hint'])
        : 'none',
      light_status:
        typeof parsed.light_status === 'string' && parsed.light_status.trim()
          ? parsed.light_status.trim()
          : fallback.light_status,
      one_line_cue: oneLineRaw.slice(0, 80),
      confidence: Number(clamp(confRaw, 0, 1).toFixed(2)),
    };
  } catch {
    return buildCoachFallback(metrics, goal);
  }
}

export function buildCompareFallback(
  before: LocalMetricsInput,
  after: LocalMetricsInput
): CompareOutput {
  const improved: string[] = [];

  if (before.isBacklit && !after.isBacklit) {
    improved.push('Reduced backlighting on subject');
  } else if ((after.backlightScore ?? 0) + 0.1 < (before.backlightScore ?? 0)) {
    improved.push('Better light balance');
  }

  const beforeTilt = Math.abs(before.horizonTiltDeg ?? 0);
  const afterTilt = Math.abs(after.horizonTiltDeg ?? 0);
  if (beforeTilt - afterTilt >= 1.5) {
    improved.push('More level horizon');
  }

  const beforeDist = Math.hypot(before.subjectOffset?.dx ?? 0, before.subjectOffset?.dy ?? 0);
  const afterDist = Math.hypot(after.subjectOffset?.dx ?? 0, after.subjectOffset?.dy ?? 0);
  if (beforeDist - afterDist >= 0.05) {
    improved.push('More centered subject framing');
  }

  const overall: CompareOutput['overall'] = improved.length > 0 ? 'better' : 'similar';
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

export function parseCompareResponse(
  rawText: string,
  before: LocalMetricsInput,
  after: LocalMetricsInput
): CompareOutput {
  try {
    const parsed = JSON.parse(stripFences(rawText)) as Record<string, unknown>;
    const overallRaw = parsed.overall;
    const overall: CompareOutput['overall'] =
      overallRaw === 'better' || overallRaw === 'similar' || overallRaw === 'worse'
        ? overallRaw
        : 'similar';

    const improved = Array.isArray(parsed.improved)
      ? parsed.improved.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 3)
      : [];

    const stillToTry = Array.isArray(parsed.still_to_try)
      ? parsed.still_to_try.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 1)
      : [];

    return {
      improved: improved.length > 0 ? improved : ['No major differences detected'],
      still_to_try: stillToTry.length > 0 ? stillToTry : ['Experiment with a slight angle shift'],
      overall,
      source: 'ai',
    };
  } catch {
    return buildCompareFallback(before, after);
  }
}
