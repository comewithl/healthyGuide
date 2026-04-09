import { useEffect, useRef, useState, useCallback } from 'react';
import { usePostureStore } from '@/stores/posture-store';
import { analyzePose, smoothAnalysis } from '../utils';
import { CAMERA_CONFIG, TIMING } from '@/utils/constants';
import type { Landmark, PostureAnalysis } from '@/types';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

interface UsePostureDetectionOptions {
  readonly stream: MediaStream | null;
  readonly enabled: boolean;
}

interface UsePostureDetectionReturn {
  readonly isReady: boolean;
  readonly isPersonPresent: boolean;
  readonly error: string | null;
  readonly fps: number;
}

const WASM_PATH = '/mediapipe/wasm';
const MODEL_PATH = '/mediapipe/models/pose_landmarker_lite.task';

/** Upper body visibility check (nose + shoulders only) */
function isUpperBodyVisible(landmarks: readonly Landmark[]): boolean {
  const indices = [0, 11, 12]; // nose, left shoulder, right shoulder
  return indices.every((i) => {
    const lm = landmarks[i];
    return lm && lm.visibility >= 0.3;
  });
}

/** Check if any person is roughly visible */
function isAnyPersonVisible(landmarks: readonly Landmark[]): boolean {
  const nose = landmarks[0];
  return !!nose && nose.visibility >= 0.2;
}

/**
 * Main-thread posture detection using MediaPipe PoseLandmarker.
 * Runs entirely on the main thread (MediaPipe depends on DOM APIs).
 * Detection is throttled to ~15 fps via requestAnimationFrame.
 */
export function usePostureDetection({
  stream,
  enabled,
}: UsePostureDetectionOptions): UsePostureDetectionReturn {
  const [isReady, setIsReady] = useState(false);
  const [isPersonPresent, setIsPersonPresent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const analysisHistoryRef = useRef<PostureAnalysis[]>([]);
  const frameCountRef = useRef(0);
  const fpsTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastDetectTimeRef = useRef(0);
  const noPersonCountRef = useRef(0);

  const updateAnalysis = usePostureStore((s) => s.updateAnalysis);
  const setStorePersonPresent = usePostureStore((s) => s.setPersonPresent);

  // Sync person presence to store
  const updatePresence = useCallback(
    (present: boolean) => {
      setIsPersonPresent(present);
      setStorePersonPresent(present);
    },
    [setStorePersonPresent],
  );

  // 1. Initialize MediaPipe PoseLandmarker
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function init() {
      try {
        const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
        if (cancelled) return;

        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: MODEL_PATH,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });

        if (cancelled) {
          landmarker.close();
          return;
        }

        landmarkerRef.current = landmarker;
        setIsReady(true);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(`MediaPipe: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    init();

    return () => {
      cancelled = true;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
      setIsReady(false);
    };
  }, [enabled]);

  // 2. Setup hidden video element
  useEffect(() => {
    if (!stream) return;

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.width = CAMERA_CONFIG.width;
    video.height = CAMERA_CONFIG.height;
    video.play().catch(() => {});

    videoRef.current = video;

    return () => {
      video.srcObject = null;
      videoRef.current = null;
    };
  }, [stream]);

  // 3. Detection loop
  useEffect(() => {
    if (!enabled || !isReady || !stream) return;

    const intervalMs = CAMERA_CONFIG.frameInterval;

    const detect = () => {
      rafRef.current = requestAnimationFrame(detect);

      const now = performance.now();
      if (now - lastDetectTimeRef.current < intervalMs) return;
      lastDetectTimeRef.current = now;

      const video = videoRef.current;
      const landmarker = landmarkerRef.current;
      if (!video || !landmarker || video.readyState < 2) return;

      console.log('[Pose] detect running, video.readyState:', video.readyState);

      try {
        const detectFn = landmarker as unknown as {
          detectForVideo(
            video: HTMLVideoElement,
            timestamp: number,
          ): { landmarks: Array<Array<{ x: number; y: number; z: number; visibility?: number }>> };
        };
        const result = detectFn.detectForVideo(video, now);

        if (result.landmarks && result.landmarks.length > 0) {
          const raw = result.landmarks[0] ?? [];
          const landmarks: Landmark[] = raw.map(
            (lm: { x: number; y: number; z: number; visibility?: number }) => ({
              x: lm.x,
              y: lm.y,
              z: lm.z,
              visibility: lm.visibility ?? 0,
            }),
          );

          frameCountRef.current++;

          // Person presence detection
          if (isUpperBodyVisible(landmarks)) {
            noPersonCountRef.current = 0;
            if (!isPersonPresent) updatePresence(true);

            const analysis = analyzePose(landmarks);
            analysisHistoryRef.current.push(analysis);

            if (analysisHistoryRef.current.length > TIMING.slidingWindowSize * 2) {
              analysisHistoryRef.current = analysisHistoryRef.current.slice(
                -TIMING.slidingWindowSize * 2,
              );
            }

            const smoothed = smoothAnalysis(
              analysisHistoryRef.current,
              TIMING.slidingWindowSize,
            );
            if (smoothed) {
              updateAnalysis(smoothed);
            }
          } else if (!isAnyPersonVisible(landmarks)) {
            // No person detected for multiple consecutive frames
            noPersonCountRef.current++;
            if (noPersonCountRef.current > 15 && isPersonPresent) {
              updatePresence(false);
            }
          }
        } else {
          // No landmarks at all
          noPersonCountRef.current++;
          if (noPersonCountRef.current > 15 && isPersonPresent) {
            updatePresence(false);
          }
        }
      } catch {
        // Detection error, skip frame
      }
    };

    rafRef.current = requestAnimationFrame(detect);

    fpsTimerRef.current = setInterval(() => {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
    }, 1000);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (fpsTimerRef.current) clearInterval(fpsTimerRef.current);
      rafRef.current = null;
      fpsTimerRef.current = null;
    };
  }, [enabled, isReady, stream, updateAnalysis, isPersonPresent, updatePresence]);

  return { isReady, isPersonPresent, error, fps };
}
