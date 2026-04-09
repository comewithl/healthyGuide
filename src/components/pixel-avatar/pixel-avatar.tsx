import { useRef, useEffect } from 'react';
import type { PostureAnalysis } from '@/types';
import styles from './pixel-avatar.module.css';

interface PixelAvatarProps {
  readonly analysis: PostureAnalysis | null;
  readonly isActive: boolean;
  readonly isPersonPresent: boolean;
  readonly width?: number;
  readonly height?: number;
}

/** Lerp helper for smooth animation */
function lerp(current: number, target: number, speed: number): number {
  return current + (target - current) * speed;
}

export function PixelAvatar({
  analysis,
  isActive,
  isPersonPresent,
  width = 280,
  height = 210,
}: PixelAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);

  // Smoothed values for fluid animation
  const smoothRef = useRef({
    headTilt: 0,
    shoulderDiff: 0,
    bodyLean: 0,
    presence: 0, // 0 = gone, 1 = present (for fade)
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const px = 4; // pixel unit
    let tick = 0;

    const draw = () => {
      frameRef.current = requestAnimationFrame(draw);
      tick++;

      // Throttle to ~20fps for pixel art feel
      if (tick % 3 !== 0) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Read theme colors
      const root = getComputedStyle(document.documentElement);
      const bg = root.getPropertyValue('--pixel-bg').trim() || '#0f380f';
      const surface = root.getPropertyValue('--pixel-surface').trim() || '#306230';
      const primary = root.getPropertyValue('--pixel-primary').trim() || '#8bac0f';
      const bright = root.getPropertyValue('--pixel-primary-bright').trim() || '#9bbc0f';
      const dim = root.getPropertyValue('--pixel-text-dim').trim() || '#6b8c0f';

      // Background
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle grid
      ctx.strokeStyle = surface;
      ctx.lineWidth = 1;
      for (let y = 0; y < canvas.height; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Smooth presence fade
      const targetPresence = isActive && isPersonPresent && analysis ? 1 : 0;
      smoothRef.current.presence = lerp(smoothRef.current.presence, targetPresence, 0.06);
      const presence = smoothRef.current.presence;

      // Desk (always visible)
      ctx.fillStyle = surface;
      ctx.fillRect(cx - 60, cy + 44, 120, px * 2);
      ctx.fillStyle = dim;
      ctx.fillRect(cx - 56, cy + 44 + px * 2, 4, 24);
      ctx.fillRect(cx + 52, cy + 44 + px * 2, 4, 24);

      // Monitor on desk
      ctx.fillStyle = surface;
      ctx.fillRect(cx - 20, cy + 16, 40, 28);
      ctx.fillStyle = bg;
      ctx.fillRect(cx - 17, cy + 19, 34, 22);
      ctx.fillStyle = primary;
      ctx.globalAlpha = 0.3 + Math.sin(tick * 0.02) * 0.1;
      ctx.fillRect(cx - 17, cy + 19, 34, 22);
      ctx.globalAlpha = 1;

      // If presence is very low, show "away" state
      if (presence < 0.05) {
        ctx.fillStyle = dim;
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('AWAY', cx, cy - 10);
        return;
      }

      // Apply presence as alpha for fade in/out
      ctx.globalAlpha = Math.min(1, presence);

      // Smooth pose values toward targets
      const speed = 0.12; // animation smoothness
      const breathe = Math.sin(tick * 0.04) * 1.5;

      if (analysis) {
        // headTilt.value: 0 = upright, high = tilted forward
        // shoulderSymmetry.value: 0 = even, high = uneven
        // trunkLean.value: 0 = straight, high = leaning
        smoothRef.current.headTilt = lerp(smoothRef.current.headTilt, analysis.headTilt.value, speed);
        smoothRef.current.shoulderDiff = lerp(smoothRef.current.shoulderDiff, analysis.shoulderSymmetry.value, speed);
        smoothRef.current.bodyLean = lerp(smoothRef.current.bodyLean, analysis.trunkLean.value, speed);
      }

      const { headTilt, shoulderDiff, bodyLean } = smoothRef.current;
      const level = analysis?.overallLevel ?? 'good';

      // Map pose to pixel offsets
      const headOffsetX = Math.round(headTilt * 0.2);            // head sways with tilt
      const headOffsetY = Math.round(bodyLean * 0.15);            // head drops when leaning
      const shoulderTilt = Math.round(shoulderDiff * 200);        // shoulder asymmetry (pixels)
      const bodySlump = Math.round(bodyLean * 0.1);               // body sinks when leaning

      // Body color based on posture level
      const bodyColor = level === 'good' ? primary
        : level === 'warning' ? '#ac8b0f'
          : '#ac0f0f';

      const bodyX = cx;
      const bodyY = cy - 4 + breathe + bodySlump;

      // === BODY (torso) ===
      ctx.fillStyle = bodyColor;
      for (let row = 0; row < 5; row++) {
        const w = row < 2 ? 6 : 5;
        ctx.fillRect(bodyX - w * px / 2, bodyY + row * px, w * px, px);
      }

      // === ARMS (with shoulder tilt) ===
      // Left arm
      ctx.fillRect(bodyX - 14 + shoulderTilt, bodyY + breathe, px * 2, px * 2);
      ctx.fillRect(bodyX - 16 + shoulderTilt, bodyY + px * 2, px, px * 4);
      // Right arm
      ctx.fillRect(bodyX + 10 - shoulderTilt, bodyY + breathe, px * 2, px * 2);
      ctx.fillRect(bodyX + 13 - shoulderTilt, bodyY + px * 2, px, px * 4);

      // Hands
      ctx.fillStyle = bright;
      ctx.fillRect(bodyX - 16 + shoulderTilt, bodyY + px * 6, px * 2, px);
      ctx.fillRect(bodyX + 12 - shoulderTilt, bodyY + px * 6, px * 2, px);

      // === HEAD ===
      const headX = bodyX + headOffsetX;
      const headY = bodyY - px * 6 + headOffsetY;

      // Hair
      ctx.fillStyle = surface;
      ctx.fillRect(headX - px * 3, headY - px * 2, px * 6, px);
      ctx.fillRect(headX - px * 3.5, headY - px, px * 7, px);

      // Face
      ctx.fillStyle = bright;
      ctx.fillRect(headX - px * 3, headY, px * 6, px * 5);

      // Eyes
      const blinking = tick % 180 < 6;
      ctx.fillStyle = bg;
      if (blinking) {
        ctx.fillRect(headX - px * 2, headY + px * 2, px * 1.5, px * 0.5);
        ctx.fillRect(headX + px * 0.5, headY + px * 2, px * 1.5, px * 0.5);
      } else {
        ctx.fillRect(headX - px * 2, headY + px * 1.5, px * 1.5, px * 1.5);
        ctx.fillRect(headX + px * 0.5, headY + px * 1.5, px * 1.5, px * 1.5);
        // Pupils follow head tilt
        ctx.fillStyle = primary;
        const pupilOff = Math.round(headTilt * 0.05);
        ctx.fillRect(headX - px * 1.5 + pupilOff, headY + px * 2, px * 0.5, px * 0.5);
        ctx.fillRect(headX + px + pupilOff, headY + px * 2, px * 0.5, px * 0.5);
      }

      // Mouth — expression based on posture
      ctx.fillStyle = bg;
      if (level === 'good') {
        // Smile
        ctx.fillRect(headX - px, headY + px * 3.5, px * 2, px * 0.5);
        ctx.fillRect(headX - px * 1.5, headY + px * 3, px * 0.5, px * 0.5);
        ctx.fillRect(headX + px, headY + px * 3, px * 0.5, px * 0.5);
      } else if (level === 'warning') {
        // Neutral
        ctx.fillRect(headX - px * 0.5, headY + px * 3.5, px, px * 0.5);
      } else {
        // Frown
        ctx.fillRect(headX - px, headY + px * 4, px * 2, px * 0.5);
        ctx.fillRect(headX - px * 1.5, headY + px * 4.5, px * 0.5, px * 0.5);
        ctx.fillRect(headX + px, headY + px * 4.5, px * 0.5, px * 0.5);
      }

      // Status indicator (pulsing dot above head)
      const indicatorColor = level === 'good' ? '#0fac0f' : level === 'warning' ? '#ac8b0f' : '#ac0f0f';
      ctx.fillStyle = indicatorColor;
      const pulse = Math.sin(tick * 0.08) > 0;
      if (pulse) {
        ctx.fillRect(headX - px, headY - px * 4, px * 2, px * 2);
      }

      ctx.globalAlpha = 1;
    };

    frameRef.current = requestAnimationFrame(draw);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [analysis, isActive, isPersonPresent, width, height]);

  return (
    <div className={styles.avatarContainer} style={{ width, height }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={styles.avatarCanvas}
      />
    </div>
  );
}
