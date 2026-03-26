import type { Landmark } from '@/types';

/** Check if upper body landmarks are visible enough for analysis */
export function hasValidLandmarks(landmarks: readonly Landmark[]): boolean {
  const upperBodyIndices = [0, 11, 12]; // nose, shoulders
  const minVisibility = 0.3;

  return upperBodyIndices.every((idx) => {
    const lm = landmarks[idx];
    return lm && lm.visibility >= minVisibility;
  });
}

/** Check if any person is detected in frame */
export function hasPersonInFrame(landmarks: readonly Landmark[]): boolean {
  const keyIndices = [0, 11, 12]; // nose, shoulders
  const minVisibility = 0.3;

  return keyIndices.some((idx) => {
    const lm = landmarks[idx];
    return lm && lm.visibility >= minVisibility;
  });
}

/** Extract only the landmarks we need (reduce data transfer) */
export function extractKeyLandmarks(landmarks: readonly Landmark[]): readonly Landmark[] {
  const keyIndices = [0, 11, 12];
  return keyIndices.map((idx) => landmarks[idx] ?? { x: 0, y: 0, z: 0, visibility: 0 });
}
