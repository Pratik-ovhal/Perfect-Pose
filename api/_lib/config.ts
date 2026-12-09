/**
 * Gemini model constants (verified on ai.google.dev/gemini-api/docs/models).
 * Both can be overridden via environment variables without code changes.
 */
export const LIVE_MODEL = process.env.LIVE_MODEL || 'gemini-3.5-flash-lite';
export const DETAIL_MODEL = process.env.DETAIL_MODEL || 'gemini-3.8-flash';

export const MAX_IMAGE_BYTES = 1_000_000; // ~1MB decoded limit

export const ALLOWED_GOALS = ['portrait', 'travel', 'product', 'couple_group'] as const;
export type Goal = (typeof ALLOWED_GOALS)[number];

export const ALLOWED_SKILLS = ['beginner', 'intermediate'] as const;
export type SkillLevel = (typeof ALLOWED_SKILLS)[number];
