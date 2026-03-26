/** Posture quality levels */
export type PostureLevel = 'good' | 'warning' | 'poor';

/** Single posture metric */
export interface PostureMetric {
  readonly name: string;
  readonly value: number;
  readonly threshold: { readonly good: number; readonly warning: number };
  readonly level: PostureLevel;
}

/** Complete posture analysis result */
export interface PostureAnalysis {
  readonly headTilt: PostureMetric;
  readonly shoulderSymmetry: PostureMetric;
  readonly trunkLean: PostureMetric;
  readonly overallScore: number;
  readonly overallLevel: PostureLevel;
  readonly timestamp: number;
}

/** Landmark point from MediaPipe */
export interface Landmark {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly visibility: number;
}

/** Posture detection state */
export interface PostureState {
  readonly isDetecting: boolean;
  readonly currentAnalysis: PostureAnalysis | null;
  readonly history: readonly PostureAnalysis[];
  readonly consecutivePoorSeconds: number;
  readonly consecutiveGoodSeconds: number;
}

/** Worker message types */
export type WorkerInMessage =
  | { readonly type: 'init'; readonly wasmPath: string }
  | { readonly type: 'detect'; readonly image: ImageBitmap; readonly timestamp: number };

export type WorkerOutMessage =
  | { readonly type: 'ready' }
  | { readonly type: 'result'; readonly landmarks: readonly Landmark[]; readonly timestamp: number }
  | { readonly type: 'error'; readonly message: string };
