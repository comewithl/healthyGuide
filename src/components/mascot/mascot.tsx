import { useRef, useEffect, memo } from 'react';
import type { MascotState } from '@/utils/constants';
import styles from './mascot.module.css';

interface MascotProps {
  readonly state: MascotState;
  readonly size?: number;
  readonly className?: string;
}

const STATUS_LABELS: Record<MascotState, string> = {
  idle: 'Monitoring...',
  happy: 'Great posture!',
  warning: 'Watch out!',
  slouching: 'Sit up straight!',
  exercising: 'Keep going!',
  sleeping: 'Zzz...',
};

/** Draw a pixel-art cat mascot on canvas */
function drawMascot(ctx: CanvasRenderingContext2D, state: MascotState) {
  const s = 4; // pixel scale
  ctx.clearRect(0, 0, 64, 64);
  ctx.imageSmoothingEnabled = false;

  const colors: Record<string, string> = {
    body: '#9bbc0f',
    dark: '#306230',
    eye: '#0f380f',
    cheek: '#8bac0f',
    accent: '#c8e84f',
  };

  // Adjust colors based on state
  if (state === 'warning' || state === 'slouching') {
    colors.body = state === 'slouching' ? '#cc3333' : '#ccaa33';
    colors.cheek = state === 'slouching' ? '#ac0f0f' : '#ac8b0f';
    colors.accent = state === 'slouching' ? '#ff6666' : '#ffcc33';
  }

  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * s, y * s, w * s, h * s);
  };

  // Ears
  fill(3, 1, 2, 2, colors.body);
  fill(11, 1, 2, 2, colors.body);
  fill(4, 2, 1, 1, colors.cheek);
  fill(11, 2, 1, 1, colors.cheek);

  // Head
  fill(4, 3, 8, 6, colors.body);
  fill(3, 4, 10, 4, colors.body);

  // Eyes
  if (state === 'sleeping') {
    // Closed eyes (horizontal lines)
    fill(5, 5, 2, 1, colors.eye);
    fill(9, 5, 2, 1, colors.eye);
  } else if (state === 'happy') {
    // Happy eyes (^ ^)
    fill(5, 5, 1, 1, colors.eye);
    fill(6, 4, 1, 1, colors.eye);
    fill(7, 5, 1, 1, colors.eye);
    fill(9, 5, 1, 1, colors.eye);
    fill(10, 4, 1, 1, colors.eye);
    fill(11, 5, 1, 1, colors.eye);
  } else {
    // Normal eyes
    fill(5, 5, 2, 2, colors.eye);
    fill(9, 5, 2, 2, colors.eye);
    // Eye highlight
    fill(5, 5, 1, 1, colors.accent);
    fill(9, 5, 1, 1, colors.accent);
  }

  // Nose
  fill(7, 7, 2, 1, colors.dark);

  // Mouth
  if (state === 'happy' || state === 'exercising') {
    fill(6, 8, 4, 1, colors.dark);
    fill(7, 8, 2, 1, colors.cheek);
  } else if (state === 'slouching') {
    // Worried mouth
    fill(7, 8, 2, 1, colors.dark);
  } else {
    fill(7, 8, 2, 1, colors.dark);
  }

  // Body
  fill(5, 9, 6, 4, colors.body);
  fill(4, 10, 8, 3, colors.body);

  // Arms
  if (state === 'exercising') {
    // Arms up
    fill(3, 8, 1, 3, colors.body);
    fill(2, 7, 1, 2, colors.body);
    fill(12, 8, 1, 3, colors.body);
    fill(13, 7, 1, 2, colors.body);
  } else {
    fill(3, 10, 1, 3, colors.body);
    fill(12, 10, 1, 3, colors.body);
  }

  // Feet
  fill(5, 13, 2, 1, colors.dark);
  fill(9, 13, 2, 1, colors.dark);

  // Health cross on body (when not slouching)
  if (state !== 'slouching' && state !== 'warning') {
    fill(7, 10, 2, 1, colors.accent);
    fill(8, 10, 1, 2, colors.accent);
    fill(7, 11, 2, 1, colors.accent);
  }
}

export const Mascot = memo(function Mascot({
  state,
  size = 64,
  className = '',
}: MascotProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawMascot(ctx, state);
  }, [state]);

  const scale = size / 64;

  return (
    <div className={`${styles.mascotContainer} ${styles[state]} ${className}`.trim()}>
      <div className={styles.sprite} style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}>
        <canvas
          ref={canvasRef}
          width={64}
          height={64}
          className={styles.mascotCanvas}
        />
      </div>
      <span className={styles.statusText}>{STATUS_LABELS[state]}</span>
    </div>
  );
});
