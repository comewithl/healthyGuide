import { useEffect, useRef, useState } from 'react';
import { usePostureStore } from '@/stores/posture-store';
import { useTimerStore } from '@/stores/timer-store';
import { useSettingsStore } from '@/stores/settings-store';
import { analyzePose, smoothAnalysis, hasValidLandmarks } from '../utils';
import { CAMERA_CONFIG, TIMING } from '@/utils/constants';
import type { Landmark, PostureAnalysis } from '@/types';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

interface UsePostureDetectionOptions {
  readonly stream: MediaStream | null;
  readonly enabled: boolean;
}

interface UsePostureDetectionReturn {
  readonly isReady: boolean;
  readonly error: string | null;
  readonly fps: number;
}

const WASM_PATH = '/mediapipe/wasm';
const MODEL_PATH = '/mediapipe/models/pose_landmarker_lite.task';

/**
 * Main-thread posture detection using MediaPipe PoseLandmarker.
 *
 * Why not a Worker?
 * - @mediapipe/tasks-vision depends on DOM APIs (document, HTMLCanvasElement)
 *   that are unavailable inside a Web Worker context.
 * - Detection is throttled to ~15 fps via requestAnimationFrame, keeping UI responsive.
 */
export function usePostureDetection({
  stream,
  enabled,
}: UsePostureDetectionOptions): UsePostureDetectionReturn {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analysisHistoryRef = useRef<PostureAnalysis[]>([]);
  const frameCountRef = useRef(0);
  const absentFrameCountRef = useRef(0);
  const lastDetectTimeRef = useRef(0);

  const { updateAnalysis, setPersonPresent, setDetecting } = usePostureStore();
  const { takeBreak, isRunning } = useTimerStore();
  const { settings } = useSettingsStore();

  const checkMode = settings.postureCheckMode;
  const lowPowerIntervalSec = settings.postureLowPowerInterval || 10;
  const lowPowerIntervalMs = lowPowerIntervalSec * 1000;
  const detectInterval = checkMode === 'lowpower' ? lowPowerIntervalMs : CAMERA_CONFIG.frameInterval;

  // 1. Initialize MediaPipe PoseLandmarker (once)
  useEffect(() => {
    if (!enabled) {
      console.log('[Pose] Detection disabled, skipping init');
      return;
    }

    let cancelled = false;

    async function init() {
      try {
        console.log('[Pose] Initializing MediaPipe PoseLandmarker...');

        const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
        if (cancelled) return;
        console.log('[Pose] FilesetResolver ready');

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
        console.log('[Pose] PoseLandmarker initialized successfully');
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        console.error('[Pose] Initialization failed:', message);
        setError(`MediaPipe init failed: ${message}`);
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

  // 2. Setup hidden video + camera stream
  useEffect(() => {
    if (!stream) {
      videoRef.current = null;
      return;
    }

    streamRef.current = stream;

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.width = CAMERA_CONFIG.width;
    video.height = CAMERA_CONFIG.height;

    const onPlaying = () => {
      console.log('[Pose] Video playing');
    };
    const onPause = () => {
      console.warn('[Pose] Video paused, attempting to restart');
      video.play().catch(() => {});
    };
    const onError = () => {
      console.error('[Pose] Video error');
    };

    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('error', onError);
    video.play().catch(() => {});

    videoRef.current = video;

    const handleStreamEnded = () => {
      console.error('[Pose] Camera stream ended');
      setError('Camera disconnected');
      setDetecting(false);
    };

    stream.getTracks().forEach((track) => {
      track.addEventListener('ended', handleStreamEnded);
    });

    return () => {
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('error', onError);
      video.srcObject = null;
      videoRef.current = null;
      streamRef.current = null;
      stream.getTracks().forEach((track) => {
        track.removeEventListener('ended', handleStreamEnded);
      });
    };
  }, [stream]);

  // 3. Detection loop with visibility handling
  useEffect(() => {
    if (!enabled || !isReady || !stream) {
      console.log('[Pose] Detection loop not starting:', { enabled, isReady, hasStream: !!stream });
      return;
    }

    console.log('[Pose] Starting detection loop', { checkMode, detectInterval });

    let rafId: number | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let fpsInterval: ReturnType<typeof setInterval> | null = null;

    const doDetection = () => {
      const now = performance.now();

      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !landmarker || video.readyState < 2) return;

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
          const landmarks: Landmark[] = raw.map((lm: { x: number; y: number; z: number; visibility?: number }) => ({
            x: lm.x,
            y: lm.y,
            z: lm.z,
            visibility: lm.visibility ?? 0,
          }));

          frameCountRef.current++;

          if (hasValidLandmarks(landmarks)) {
            absentFrameCountRef.current = 0;
            setPersonPresent(true);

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
          } else {
            absentFrameCountRef.current++;
            if (absentFrameCountRef.current > 15 && isRunning) {
              setPersonPresent(false);
              takeBreak();
              absentFrameCountRef.current = 0;
            }
          }
        } else {
          absentFrameCountRef.current++;
          if (absentFrameCountRef.current > 15 && isRunning) {
            setPersonPresent(false);
            takeBreak();
            absentFrameCountRef.current = 0;
          }
          frameCountRef.current++;
        }
      } catch (err) {
        console.error('[Pose] Detection error:', err);
      }
    };

    const detect = () => {
      rafId = requestAnimationFrame(detect);
      const now = performance.now();
      if (now - lastDetectTimeRef.current < CAMERA_CONFIG.frameInterval) return;
      lastDetectTimeRef.current = now;
      doDetection();
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      } else {
        lastDetectTimeRef.current = 0;
        if (checkMode === 'lowpower') {
          if (!intervalId) {
            intervalId = setInterval(doDetection, detectInterval);
          }
        } else {
          if (!rafId) {
            rafId = requestAnimationFrame(detect);
          }
        }
      }
    };

    if (checkMode === 'lowpower') {
      intervalId = setInterval(doDetection, detectInterval);
    } else {
      rafId = requestAnimationFrame(detect);
    }

    fpsInterval = setInterval(() => {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
    }, 1000);

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (intervalId) clearInterval(intervalId);
      if (fpsInterval) clearInterval(fpsInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      console.log('[Pose] Detection loop stopped');
    };
  }, [enabled, isReady, stream, updateAnalysis, setPersonPresent, takeBreak, isRunning, checkMode, detectInterval]);

  return { isReady, error, fps };
}
