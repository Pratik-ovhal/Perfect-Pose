export type Goal = 'portrait' | 'travel' | 'product' | 'couple_group';

export type SkillLevel = 'beginner' | 'intermediate';

export type Screen = 'welcome' | 'goal' | 'camera' | 'camera-denied' | 'before-after';

export type DirectionHint = 'left' | 'right' | 'up' | 'down' | 'none';

export interface LocalMetrics {
  brightness: number;       // 0..1 average luminance
  backlightScore: number;   // 0..1 (higher = brighter edges vs darker center)
  isBacklit: boolean;
  horizonTiltDeg: number;   // estimated tilt in degrees (-15..15)
  subjectOffset: {
    dx: number;             // -0.5..0.5 horizontal offset from center
    dy: number;             // -0.5..0.5 vertical offset from center
  };
  motionDiff: number;       // 0..1 normalized frame-to-frame difference
}

export interface CoachingResult {
  lighting: string;
  composition: string;
  pose_tip: string;
  camera_move: string;
  direction_hint: DirectionHint;
  light_status: string;
  one_line_cue: string;
  confidence: number;       // 0..1
}

export interface CapturedShot {
  dataUrl: string;          // Full-res or display JPEG data URL kept in memory only
  analysisBase64: string;   // ~512px JPEG base64 (without data: prefix) for API
  metrics: LocalMetrics;
  coaching: CoachingResult;
}

export interface CompareResult {
  improved: string[];
  still_to_try: string[];
  overall: 'better' | 'similar' | 'worse';
  source: 'ai' | 'measurements';
}
