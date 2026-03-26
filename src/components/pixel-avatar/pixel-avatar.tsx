import { useRef, useEffect } from 'react';
import type { PostureAnalysis } from '@/types';
import styles from './pixel-avatar.module.css';

interface PixelAvatarProps {
  readonly analysis: PostureAnalysis | null;
  readonly isActive: boolean;
  readonly width?: number;
  readonly height?: number;
}

export function PixelAvatar({
  analysis,
  isActive,
  width = 280,
  height = 210,
}: PixelAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const smoothedRef = useRef({ headTilt: 0, shoulderDiff: 0, trunkLean: 0 });
  const frameRef = useRef<number | null>(null);
  const isFirstFrameRef = useRef(true);

  useEffect(() => {
    if (!analysis || !isActive) return;
    if (isFirstFrameRef.current) {
      smoothedRef.current = {
        headTilt: analysis.headTilt.value,
        shoulderDiff: analysis.shoulderSymmetry.value,
        trunkLean: analysis.trunkLean.value,
      };
      isFirstFrameRef.current = false;
    }
  }, [analysis, isActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const px = 4;
    let tick = 0;
    let lastDraw = 0;
    const frameInterval = 50;

    const draw = (timestamp: number) => {
      if (timestamp - lastDraw < frameInterval) {
        frameRef.current = requestAnimationFrame(draw);
        return;
      }
      lastDraw = timestamp;
      tick++;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const style = getComputedStyle(document.documentElement);
      const bgColor = style.getPropertyValue('--pixel-bg').trim() || '#0f380f';
      const surfaceColor = style.getPropertyValue('--pixel-surface').trim() || '#306230';
      const primaryColor = style.getPropertyValue('--pixel-primary').trim() || '#8bac0f';
      const brightColor = style.getPropertyValue('--pixel-primary-bright').trim() || '#9bbc0f';
      const textDim = style.getPropertyValue('--pixel-text-dim').trim() || '#6b8c0f';

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = surfaceColor;
      ctx.lineWidth = 1;
      for (let y = 0; y < canvas.height; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      ctx.fillStyle = surfaceColor;
      ctx.fillRect(cx - 60, cy + 44, 120, px * 2);
      ctx.fillStyle = textDim;
      ctx.fillRect(cx - 56, cy + 44 + px * 2, 4, 24);
      ctx.fillRect(cx + 52, cy + 44 + px * 2, 4, 24);

      ctx.fillStyle = surfaceColor;
      ctx.fillRect(cx - 20, cy + 16, 40, 28);
      ctx.fillStyle = bgColor;
      ctx.fillRect(cx - 17, cy + 19, 34, 22);
      ctx.fillStyle = primaryColor;
      ctx.globalAlpha = 0.3 + Math.sin(tick * 0.03) * 0.1;
      ctx.fillRect(cx - 17, cy + 19, 34, 22);
      ctx.globalAlpha = 1;

      const breathe = Math.sin(tick * 0.05) * 2;
      const bodyY = cy - 4 + breathe;

      const baseBodyX = cx;
      const baseBodyY = bodyY;

      if (isActive && analysis && !isFirstFrameRef.current) {
        const smoothing = 0.08;
        smoothedRef.current.headTilt += (analysis.headTilt.value - smoothedRef.current.headTilt) * smoothing;
        smoothedRef.current.shoulderDiff += (analysis.shoulderSymmetry.value - smoothedRef.current.shoulderDiff) * smoothing;
        smoothedRef.current.trunkLean += (analysis.trunkLean.value - smoothedRef.current.trunkLean) * smoothing;

        const headTilt = smoothedRef.current.headTilt;
        const shoulderDiff = smoothedRef.current.shoulderDiff;
        const trunkLean = smoothedRef.current.trunkLean;
        const level = analysis.overallLevel;

        const bodyColor = level === 'good'
          ? primaryColor
          : level === 'warning'
            ? '#ac8b0f'
            : '#ac0f0f';

        const shoulderTilt = Math.round(shoulderDiff * 20);
        const headOffsetX = Math.round(headTilt * 0.15);
        const headOffsetY = Math.round(trunkLean * 0.1);

        const bodyX = baseBodyX;
        const bodyYAdjusted = baseBodyY;

        ctx.fillStyle = bodyColor;
        for (let row = 0; row < 5; row++) {
          const w = row < 2 ? 6 : 5;
          ctx.fillRect(bodyX - w * px / 2, bodyYAdjusted + row * px, w * px, px);
        }

        ctx.fillRect(bodyX - 14 + shoulderTilt, bodyYAdjusted + breathe, px * 2, px * 2);
        ctx.fillRect(bodyX + 10 - shoulderTilt, bodyYAdjusted + breathe, px * 2, px * 2);
        ctx.fillRect(bodyX - 16 + shoulderTilt, bodyYAdjusted + px * 2, px, px * 4);
        ctx.fillRect(bodyX + 13 - shoulderTilt, bodyYAdjusted + px * 2, px, px * 4);

        ctx.fillStyle = brightColor;
        ctx.fillRect(bodyX - 16 + shoulderTilt, bodyYAdjusted + px * 6, px * 2, px);
        ctx.fillRect(bodyX + 12 - shoulderTilt, bodyYAdjusted + px * 6, px * 2, px);

        const headX = bodyX + headOffsetX;
        const headY = bodyYAdjusted - px * 6 + headOffsetY;

        ctx.fillStyle = surfaceColor;
        ctx.fillRect(headX - px * 3, headY - px * 2, px * 6, px);
        ctx.fillRect(headX - px * 3.5, headY - px, px * 7, px);

        ctx.fillStyle = brightColor;
        ctx.fillRect(headX - px * 3, headY, px * 6, px * 5);

        const blinking = tick % 120 < 4;
        ctx.fillStyle = bgColor;
        if (blinking) {
          ctx.fillRect(headX - px * 2, headY + px * 2, px * 1.5, px * 0.5);
          ctx.fillRect(headX + px * 0.5, headY + px * 2, px * 1.5, px * 0.5);
        } else {
          ctx.fillRect(headX - px * 2, headY + px * 1.5, px * 1.5, px * 1.5);
          ctx.fillRect(headX + px * 0.5, headY + px * 1.5, px * 1.5, px * 1.5);
          ctx.fillStyle = primaryColor;
          const pupilOff = Math.round(headTilt * 0.04);
          ctx.fillRect(headX - px * 1.5 + pupilOff, headY + px * 2, px * 0.5, px * 0.5);
          ctx.fillRect(headX + px + pupilOff, headY + px * 2, px * 0.5, px * 0.5);
        }

        ctx.fillStyle = bgColor;
        if (level === 'good') {
          ctx.fillRect(headX - px, headY + px * 3.5, px * 2, px * 0.5);
        } else if (level === 'warning') {
          ctx.fillRect(headX - px * 0.5, headY + px * 3.5, px, px * 0.5);
        } else {
          ctx.fillRect(headX - px, headY + px * 4, px * 2, px * 0.5);
        }

        const indicatorColor = level === 'good' ? '#0fac0f' : level === 'warning' ? '#ac8b0f' : '#ac0f0f';
        ctx.fillStyle = indicatorColor;
        const indicatorY = headY - px * 5;
        const pulse = Math.sin(tick * 0.1) > 0;
        if (pulse) {
          ctx.fillRect(headX - px, indicatorY, px * 2, px * 2);
        }
      } else {
        const bodyX = baseBodyX;
        const bodyYAdjusted = baseBodyY;

        ctx.fillStyle = primaryColor;
        for (let row = 0; row < 5; row++) {
          const w = row < 2 ? 6 : 5;
          ctx.fillRect(bodyX - w * px / 2, bodyYAdjusted + row * px, w * px, px);
        }

        ctx.fillRect(bodyX - 14, bodyYAdjusted + breathe, px * 2, px * 2);
        ctx.fillRect(bodyX + 10, bodyYAdjusted + breathe, px * 2, px * 2);
        ctx.fillRect(bodyX - 16, bodyYAdjusted + px * 2, px, px * 4);
        ctx.fillRect(bodyX + 13, bodyYAdjusted + px * 2, px, px * 4);

        ctx.fillStyle = brightColor;
        ctx.fillRect(bodyX - 16, bodyYAdjusted + px * 6, px * 2, px);
        ctx.fillRect(bodyX + 12, bodyYAdjusted + px * 6, px * 2, px);

        const headX = bodyX;
        const headY = bodyYAdjusted - px * 6;

        ctx.fillStyle = surfaceColor;
        ctx.fillRect(headX - px * 3, headY - px * 2, px * 6, px);
        ctx.fillRect(headX - px * 3.5, headY - px, px * 7, px);

        ctx.fillStyle = brightColor;
        ctx.fillRect(headX - px * 3, headY, px * 6, px * 5);

        const blinking = tick % 120 < 4;
        ctx.fillStyle = bgColor;
        if (blinking) {
          ctx.fillRect(headX - px * 2, headY + px * 2, px * 1.5, px * 0.5);
          ctx.fillRect(headX + px * 0.5, headY + px * 2, px * 1.5, px * 0.5);
        } else {
          ctx.fillRect(headX - px * 2, headY + px * 1.5, px * 1.5, px * 1.5);
          ctx.fillRect(headX + px * 0.5, headY + px * 1.5, px * 1.5, px * 1.5);
          ctx.fillStyle = primaryColor;
          ctx.fillRect(headX - px * 1.5, headY + px * 2, px * 0.5, px * 0.5);
          ctx.fillRect(headX + px, headY + px * 2, px * 0.5, px * 0.5);
        }

        ctx.fillStyle = bgColor;
        ctx.fillRect(headX - px, headY + px * 3.5, px * 2, px * 0.5);

        ctx.fillStyle = textDim;
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Z z z', cx + 20, cy - 36);
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [analysis, isActive, width, height]);

  useEffect(() => {
    if (!isActive) {
      isFirstFrameRef.current = true;
    }
  }, [isActive]);

  return (
    <div className={styles.avatarContainer} style={{ width, height }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={styles.avatarCanvas}
      />
      <div className={styles.statusDot} data-active={isActive} />
    </div>
  );
}
