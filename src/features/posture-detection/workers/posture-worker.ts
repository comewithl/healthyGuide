/**
 * Posture Detection Web Worker
 *
 * Runs MediaPipe Pose Landmarker in a dedicated thread.
 * Receives ImageBitmap frames, returns pose landmarks.
 */

import type { WorkerInMessage, WorkerOutMessage, Landmark } from '@/types';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

// Worker state
let poseLandmarker: PoseLandmarker | null = null;
let isReady = false;

/** Initialize MediaPipe Pose Landmarker */
async function initPoseLandmarker(wasmPath: string) {
  try {
    console.log('[Worker] Initializing MediaPipe with wasmPath:', wasmPath);

    const filesetResolver = await FilesetResolver.forVisionTasks(wasmPath);
    console.log('[Worker] FilesetResolver ready');

    poseLandmarker = await PoseLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        delegate: 'CPU',
      },
      runningMode: 'IMAGE',
      numPoses: 1,
    });

    isReady = true;
    console.log('[Worker] PoseLandmarker initialized, sending ready message');
    const msg: WorkerOutMessage = { type: 'ready' };
    self.postMessage(msg);
  } catch (error) {
    console.error('[Worker] Initialization failed:', error);
    const msg: WorkerOutMessage = {
      type: 'error',
      message: `Failed to init MediaPipe: ${error instanceof Error ? error.message : String(error)}`,
    };
    self.postMessage(msg);
  }
}

/** Process a single frame */
async function detectPose(image: ImageBitmap, timestamp: number) {
  if (!poseLandmarker || !isReady) {
    console.warn('[Worker] detectPose called but not ready', { isReady, hasLandmarker: !!poseLandmarker });
    return;
  }

  try {
    // Create an OffscreenCanvas to draw the ImageBitmap
    const canvas = new OffscreenCanvas(image.width, image.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.error('[Worker] Failed to get canvas context');
      return;
    }

    ctx.drawImage(image, 0, 0);
    image.close(); // Release the bitmap

    // Run detection
    const result = poseLandmarker.detect(canvas);

    if (result.landmarks && result.landmarks.length > 0) {
      const landmarks: Landmark[] = (result.landmarks[0] ?? []).map((lm: { x: number; y: number; z: number; visibility: number }) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility,
      }));

      console.log('[Worker] Detection result:', { landmarkCount: landmarks.length, timestamp });
      const msg: WorkerOutMessage = { type: 'result', landmarks, timestamp };
      self.postMessage(msg);
    } else {
      console.warn('[Worker] No landmarks detected in frame');
    }
  } catch (error) {
    console.error('[Worker] Detection error:', error);
    const msg: WorkerOutMessage = {
      type: 'error',
      message: `Detection error: ${error instanceof Error ? error.message : 'Unknown'}`,
    };
    self.postMessage(msg);
  }
}

// Message handler
self.onmessage = (event: MessageEvent<WorkerInMessage>) => {
  const data = event.data;
  console.log('[Worker] Received message:', data.type);

  switch (data.type) {
    case 'init':
      console.log('[Worker] Init message received, wasmPath:', data.wasmPath);
      initPoseLandmarker(data.wasmPath);
      break;
    case 'detect':
      console.log('[Worker] Detect message received, image:', data.image);
      detectPose(data.image, data.timestamp);
      break;
  }
};
