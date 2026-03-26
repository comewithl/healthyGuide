import { useRef, useEffect, type ReactNode } from 'react';
import styles from './camera-preview.module.css';

interface CameraPreviewProps {
  readonly stream: MediaStream | null;
  readonly isActive: boolean;
  readonly width?: number;
  readonly height?: number;
  readonly overlay?: ReactNode;
  readonly className?: string;
}

export function CameraPreview({
  stream,
  isActive,
  width = 320,
  height = 240,
  overlay,
  className = '',
}: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      video.srcObject = stream;
      video.play().catch(() => {
        // Autoplay may be blocked, that's fine
      });
    } else {
      video.srcObject = null;
    }
  }, [stream]);

  return (
    <div
      className={`${styles.cameraPreview} ${styles.pixelFilter} ${className}`.trim()}
      style={{ width, height }}
    >
      {stream ? (
        <>
          <video
            ref={videoRef}
            className={styles.video}
            autoPlay
            playsInline
            muted
          />
          <div className={`${styles.statusDot} ${isActive ? styles.active : styles.inactive}`} />
          {overlay && <div className={styles.overlay}>{overlay}</div>}
        </>
      ) : (
        <div className={styles.placeholder}>
          <span className={styles.cameraIcon}>[CAM]</span>
          <span>Camera not active</span>
        </div>
      )}
    </div>
  );
}
