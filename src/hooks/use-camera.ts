import { useState, useCallback, useRef, useEffect } from 'react';
import { CAMERA_CONFIG } from '@/utils/constants';

interface UseCameraReturn {
  readonly stream: MediaStream | null;
  readonly isActive: boolean;
  readonly error: string | null;
  readonly videoRef: React.RefObject<HTMLVideoElement | null>;
  readonly startCamera: (deviceId?: string) => Promise<void>;
  readonly stopCamera: () => void;
  readonly getDevices: () => Promise<MediaDeviceInfo[]>;
}

export function useCamera(): UseCameraReturn {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    setIsActive(false);
    setError(null);
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      try {
        // Stop any existing stream
        stopCamera();

        const constraints: MediaStreamConstraints = {
          video: {
            width: { ideal: CAMERA_CONFIG.width },
            height: { ideal: CAMERA_CONFIG.height },
            frameRate: { ideal: CAMERA_CONFIG.targetFps },
            ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          },
          audio: false,
        };

        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = mediaStream;
        setStream(mediaStream);
        setIsActive(true);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to access camera';
        setError(message);
        setIsActive(false);
      }
    },
    [stopCamera],
  );

  const getDevices = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === 'videoinput');
    } catch {
      return [];
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return { stream, isActive, error, videoRef, startCamera, stopCamera, getDevices };
}
