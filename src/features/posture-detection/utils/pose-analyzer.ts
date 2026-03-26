import type { Landmark, PostureAnalysis, PostureMetric, PostureLevel } from '@/types';
import { POSTURE_THRESHOLDS, POSTURE_WEIGHTS } from '@/utils/constants';

/** Midpoint of two landmarks */
function midpoint(a: Landmark, b: Landmark): Landmark {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
    visibility: Math.min(a.visibility, b.visibility),
  };
}

/** Classify a value against thresholds */
function classifyLevel(value: number, thresholds: { readonly good: number; readonly warning: number }): PostureLevel {
  if (value <= thresholds.good) return 'good';
  if (value <= thresholds.warning) return 'warning';
  return 'poor';
}

/** Score a metric (0-100, higher is better) */
function scoreMetric(value: number, thresholds: { readonly good: number; readonly warning: number }): number {
  if (value <= thresholds.good) return 100;
  if (value >= thresholds.warning * 1.5) return 0;
  // Linear interpolation between good and poor
  const range = thresholds.warning * 1.5 - thresholds.good;
  return Math.max(0, 100 - ((value - thresholds.good) / range) * 100);
}

/** MediaPipe pose landmark indices */
const LANDMARKS = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
} as const;

/** Analyze pose landmarks and produce posture metrics (upper body only) */
export function analyzePose(landmarks: readonly Landmark[]): PostureAnalysis {
  const nose = landmarks[LANDMARKS.NOSE];
  const leftShoulder = landmarks[LANDMARKS.LEFT_SHOULDER];
  const rightShoulder = landmarks[LANDMARKS.RIGHT_SHOULDER];

  if (!nose || !leftShoulder || !rightShoulder) {
    return createDefaultAnalysis();
  }

  const shoulderMid = midpoint(leftShoulder, rightShoulder);

  // Head forward tilt: nose-shoulder distance
  // y: 0=top, 1=bottom. Larger distance = upright, smaller = forward head
  // Normal upright: ~0.15-0.20, Forward head posture: ~0.08-0.12
  const noseShoulderYDist = shoulderMid.y - nose.y;
  // Convert to angle-like score: small distance = high tilt (bad), large = low tilt (good)
  // Score = (distance - min) / (max - min) * 100
  const headTiltScore = Math.max(0, Math.min(100, (noseShoulderYDist - 0.08) / 0.12 * 100));
  const headTiltDeg = 100 - headTiltScore; // Invert: 0=good, 100=bad

  // 2. Shoulder symmetry: y difference
  const shoulderDiff = Math.abs(leftShoulder.y - rightShoulder.y);

  // 3. Upper body lean (same metric as head tilt, different scale)
  const upperBodyLeanDeg = Math.max(0, (0.35 - noseShoulderYDist) * 50);

  // Build metrics
  const headTilt: PostureMetric = {
    name: 'Head Tilt',
    value: headTiltDeg,
    threshold: POSTURE_THRESHOLDS.headTilt,
    level: classifyLevel(headTiltDeg, POSTURE_THRESHOLDS.headTilt),
  };

  const shoulderSymmetry: PostureMetric = {
    name: 'Shoulder Symmetry',
    value: shoulderDiff,
    threshold: POSTURE_THRESHOLDS.shoulderSymmetry,
    level: classifyLevel(shoulderDiff, POSTURE_THRESHOLDS.shoulderSymmetry),
  };

  const trunkLean: PostureMetric = {
    name: 'Upper Body Lean',
    value: upperBodyLeanDeg,
    threshold: POSTURE_THRESHOLDS.trunkLean,
    level: classifyLevel(upperBodyLeanDeg, POSTURE_THRESHOLDS.trunkLean),
  };

  // Weighted score (head + shoulders + upper body lean)
  const headScore = scoreMetric(headTiltDeg, POSTURE_THRESHOLDS.headTilt);
  const shoulderScore = scoreMetric(shoulderDiff, POSTURE_THRESHOLDS.shoulderSymmetry);
  const trunkScore = scoreMetric(upperBodyLeanDeg, POSTURE_THRESHOLDS.trunkLean);

  const overallScore =
    headScore * POSTURE_WEIGHTS.headTilt +
    shoulderScore * POSTURE_WEIGHTS.shoulderSymmetry +
    trunkScore * POSTURE_WEIGHTS.trunkLean;

  const overallLevel: PostureLevel =
    overallScore >= 70 ? 'good' : overallScore >= 40 ? 'warning' : 'poor';

  return {
    headTilt,
    shoulderSymmetry,
    trunkLean,
    overallScore,
    overallLevel,
    timestamp: Date.now(),
  };
}

function createDefaultAnalysis(): PostureAnalysis {
  const defaultMetric: PostureMetric = {
    name: 'Unknown',
    value: 0,
    threshold: { good: 0, warning: 0 },
    level: 'good',
  };

  return {
    headTilt: { ...defaultMetric, name: 'Head Tilt' },
    shoulderSymmetry: { ...defaultMetric, name: 'Shoulder Symmetry' },
    trunkLean: { ...defaultMetric, name: 'Trunk Lean' },
    overallScore: 0,
    overallLevel: 'good',
    timestamp: Date.now(),
  };
}

/** Sliding window median smoothing */
export function smoothAnalysis(
  history: readonly PostureAnalysis[],
  windowSize: number,
): PostureAnalysis | null {
  if (history.length === 0) return null;

  const window = history.slice(-windowSize);
  const scores = window.map((a) => a.overallScore).sort((a, b) => a - b);
  const medianScore = scores[Math.floor(scores.length / 2)] ?? 0;

  // Return the analysis closest to the median score
  const closest = window.reduce((best, current) =>
    Math.abs(current.overallScore - medianScore) < Math.abs(best.overallScore - medianScore)
      ? current
      : best
  );

  return closest;
}
