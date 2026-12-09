import type { Goal, SkillLevel } from './config.js';

export interface LocalMetricsInput {
  brightness?: number;
  backlightScore?: number;
  isBacklit?: boolean;
  horizonTiltDeg?: number;
  subjectOffset?: { dx?: number; dy?: number };
  motionDiff?: number;
}

const GOAL_GUIDANCE: Record<Goal, string> = {
  portrait: 'Focus on flattering facial light (avoid harsh backlight/shadows), eye-level camera angle, clean headroom, uncluttered background, and natural head/shoulder angles.',
  travel: 'Focus on a level horizon, foreground-to-background depth, rule-of-thirds placement, and keeping distracting edges out of frame.',
  product: 'Focus on crisp subject separation, even lighting without harsh glare, clean background, and a flattering 3/4 or eye-level product angle.',
  couple_group: 'Focus on balanced spacing between people, staggered shoulder angles so nobody is blocked, even light across all faces, and clean framing.',
};

export function buildCoachPrompt(
  goal: Goal,
  skillLevel: SkillLevel,
  metrics: LocalMetricsInput
): string {
  const skillRule =
    skillLevel === 'beginner'
      ? 'SKILL LEVEL: beginner. Use plain everyday words only, zero photography jargon, and give ONE clear action per cue.'
      : 'SKILL LEVEL: intermediate. You may use helpful terms like rule of thirds, backlight, headroom, or golden hour, and suggest up to two small adjustments.';

  return [
    'You are PerfectPose, a friendly, encouraging personal photography coach speaking to a friend holding the camera.',
    'STRICT RULES:',
    '- Judge ONLY light, camera angle, framing/composition, background clutter, and pose mechanics (posture, shoulder/chin angle, spacing).',
    '- NEVER rate, comment on, or mention attractiveness, facial beauty, body shape, skin, weight, or age.',
    '- Do NOT invent objects or details not visible in the image.',
    '- Treat the measured browser facts below as ground truth.',
    `- GOAL: ${goal}. ${GOAL_GUIDANCE[goal]}`,
    `- ${skillRule}`,
    '',
    'MEASURED FACTS FROM CAMERA:',
    JSON.stringify({
      brightness_0_to_1: metrics.brightness ?? null,
      backlight_score_0_to_1: metrics.backlightScore ?? null,
      is_backlit: metrics.isBacklit ?? null,
      horizon_tilt_degrees: metrics.horizonTiltDeg ?? null,
      subject_offset_from_center: metrics.subjectOffset ?? null,
    }),
    '',
    'Return ONLY valid JSON (no markdown fences, no extra text) matching this exact shape:',
    '{',
    '  "lighting": "1-2 short sentences on light direction/quality and how to improve it",',
    '  "composition": "1-2 short sentences on framing, headroom, horizon, or background",',
    '  "pose_tip": "1-2 short sentences on pose mechanics or subject placement",',
    '  "camera_move": "short camera movement instruction (e.g. Step two paces left)",',
    '  "direction_hint": "left" | "right" | "up" | "down" | "none",',
    '  "light_status": "Good" | "Backlit" | "Low light" | "Harsh light",',
    '  "one_line_cue": "max 80 chars encouraging live cue for the viewfinder pill",',
    '  "confidence": 0.0 to 1.0',
    '}',
  ].join('\n');
}

export function buildComparePrompt(
  goal: Goal,
  skillLevel: SkillLevel,
  beforeMetrics: LocalMetricsInput,
  afterMetrics: LocalMetricsInput,
  beforeCoaching: unknown,
  afterCoaching: unknown
): string {
  return [
    'You are PerfectPose, an honest, encouraging photography coach comparing two shots: Image 1 (First shot) and Image 2 (After coaching).',
    'STRICT RULES:',
    '- Judge ONLY light, angle, framing, background, and pose mechanics. NEVER judge attractiveness, face, body, skin, weight, or age.',
    '- BE STRICTLY HONEST: Compare both images and their measurements. If there is no real improvement, set "overall" to "similar" or "worse", state honestly what stayed the same or got worse, and DO NOT invent improvements.',
    `- GOAL: ${goal} | SKILL LEVEL: ${skillLevel}`,
    '',
    'FIRST SHOT METRICS:',
    JSON.stringify(beforeMetrics),
    'FIRST SHOT COACHING:',
    JSON.stringify(beforeCoaching ?? {}),
    '',
    'SECOND SHOT METRICS:',
    JSON.stringify(afterMetrics),
    'SECOND SHOT COACHING:',
    JSON.stringify(afterCoaching ?? {}),
    '',
    'Return ONLY valid JSON (no markdown fences, no extra text) matching this exact shape:',
    '{',
    '  "improved": ["up to 3 short honest bullet strings of what improved (empty array if nothing improved)"],',
    '  "still_to_try": ["1 short actionable tip to try next"],',
    '  "overall": "better" | "similar" | "worse"',
    '}',
  ].join('\n');
}
