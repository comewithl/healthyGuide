import styles from './scanline-overlay.module.css';

interface ScanlineOverlayProps {
  readonly enabled?: boolean;
}

export function ScanlineOverlay({ enabled = true }: ScanlineOverlayProps) {
  if (!enabled) return null;

  return (
    <>
      <div className={`${styles.overlay} ${styles.scanlines}`} />
      <div className={`${styles.overlay} ${styles.vignette}`} />
      <div className={`${styles.overlay} ${styles.glow}`} />
    </>
  );
}
