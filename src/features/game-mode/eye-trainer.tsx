import { useState, useEffect, useCallback, useRef } from 'react';
import { PixelButton } from '@/components/pixel-button';
import { HealthBar } from '@/components/health-bar';
import { useGameStore } from '@/stores/game-store';
import { XP_REWARDS } from '@/utils/constants';
import styles from './eye-trainer.module.css';

interface EyeTrainerProps {
  readonly onEnd: () => void;
}

type Pattern = 'circle' | 'horizontal' | 'vertical' | 'focus';

interface Exercise {
  readonly name: string;
  readonly pattern: Pattern;
  readonly duration: number;
  readonly instruction: string;
}

const EXERCISES: readonly Exercise[] = [
  { name: 'Circle', pattern: 'circle', duration: 15000, instruction: 'Follow the ball with your eyes' },
  { name: 'Left-Right', pattern: 'horizontal', duration: 10000, instruction: 'Track the ball horizontally' },
  { name: 'Up-Down', pattern: 'vertical', duration: 10000, instruction: 'Track the ball vertically' },
  { name: 'Far Focus', pattern: 'focus', duration: 20000, instruction: 'Look at something 20ft away for 20 seconds' },
];

const TOTAL_DURATION = EXERCISES.reduce((sum, e) => sum + e.duration, 0);

function getBallPosition(pattern: Pattern, t: number): { x: number; y: number } {
  const normalized = t % 1;
  const cx = 150, cy = 100, r = 60;

  switch (pattern) {
    case 'circle': {
      const angle = normalized * Math.PI * 2;
      return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    }
    case 'horizontal': {
      const x = cx + Math.sin(normalized * Math.PI * 2) * r;
      return { x, y: cy };
    }
    case 'vertical': {
      const y = cy + Math.sin(normalized * Math.PI * 2) * r;
      return { x: cx, y };
    }
    case 'focus':
      return { x: cx, y: cy };
  }
}

export function EyeTrainer({ onEnd }: EyeTrainerProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef(0);
  const exerciseStartRef = useRef(0);
  const { addXp, endGame } = useGameStore();

  const currentExercise = EXERCISES[exerciseIndex];

  const drawBall = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentExercise) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const now = Date.now();
    const elapsed = now - exerciseStartRef.current;
    const totalElapsed = now - startTimeRef.current;

    // Update progress
    setProgress(Math.min(100, (totalElapsed / TOTAL_DURATION) * 100));

    // Check if exercise is done
    if (elapsed >= currentExercise.duration) {
      if (exerciseIndex < EXERCISES.length - 1) {
        setExerciseIndex((i) => i + 1);
        exerciseStartRef.current = now;
      } else {
        setPhase('done');
        return;
      }
    }

    // Clear
    ctx.fillStyle = '#0f380f';
    ctx.fillRect(0, 0, 300, 200);

    // Draw grid
    ctx.strokeStyle = '#1a4a1a';
    ctx.lineWidth = 1;
    for (let x = 0; x < 300; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 200);
      ctx.stroke();
    }
    for (let y = 0; y < 200; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(300, y);
      ctx.stroke();
    }

    // Draw ball
    const t = (elapsed / 2000) % 1; // One cycle per 2 seconds
    const { x, y } = getBallPosition(currentExercise.pattern, t);

    if (currentExercise.pattern === 'focus') {
      // Pulsing dot for focus exercise
      const pulse = 6 + Math.sin(elapsed / 500) * 3;
      ctx.fillStyle = '#9bbc0f';
      ctx.fillRect(x - pulse, y - pulse, pulse * 2, pulse * 2);
      ctx.fillStyle = '#c8e84f';
      ctx.fillRect(x - 2, y - 2, 4, 4);
    } else {
      // Moving pixel ball
      ctx.fillStyle = '#8bac0f';
      ctx.fillRect(x - 6, y - 6, 12, 12);
      ctx.fillStyle = '#9bbc0f';
      ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.fillStyle = '#c8e84f';
      ctx.fillRect(x - 2, y - 2, 4, 4);

      // Trail
      for (let i = 1; i <= 3; i++) {
        const trailT = ((elapsed - i * 100) / 2000) % 1;
        const trail = getBallPosition(currentExercise.pattern, trailT);
        const alpha = (4 - i) / 4;
        ctx.globalAlpha = alpha * 0.3;
        ctx.fillStyle = '#8bac0f';
        ctx.fillRect(trail.x - 3, trail.y - 3, 6, 6);
      }
      ctx.globalAlpha = 1;
    }

    animRef.current = requestAnimationFrame(drawBall);
  }, [currentExercise, exerciseIndex]);

  useEffect(() => {
    if (phase !== 'playing') return;

    startTimeRef.current = Date.now();
    exerciseStartRef.current = Date.now();
    animRef.current = requestAnimationFrame(drawBall);

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [phase, drawBall]);

  const handleStart = useCallback(() => {
    setPhase('playing');
    setExerciseIndex(0);
    setProgress(0);
  }, []);

  const handleFinish = useCallback(() => {
    addXp(XP_REWARDS.eyeTrainerCompleted);
    endGame();
    onEnd();
  }, [addXp, endGame, onEnd]);

  if (phase === 'ready') {
    return (
      <div className={styles.eyeTrainer}>
        <div className={styles.title}>EYE TRAINER</div>
        <div className={styles.instructions}>
          <p>Follow the pixel ball with your eyes.</p>
          <p>Keep your head still!</p>
          <p>Includes the 20-20-20 rule exercise.</p>
        </div>
        <PixelButton onClick={handleStart} size="large">
          START!
        </PixelButton>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className={styles.eyeTrainer}>
        <div className={styles.resultTitle}>EYES REFRESHED!</div>
        <div className={styles.resultXp}>+{XP_REWARDS.eyeTrainerCompleted} XP</div>
        <PixelButton onClick={handleFinish}>CONTINUE</PixelButton>
      </div>
    );
  }

  return (
    <div className={styles.eyeTrainer}>
      <div className={styles.header}>
        <span className={styles.title}>EYE TRAINER</span>
        <PixelButton onClick={handleFinish} variant="ghost" size="small">
          [QUIT]
        </PixelButton>
      </div>

      <canvas
        ref={canvasRef}
        width={300}
        height={200}
        className={styles.canvas}
      />

      <div className={styles.exerciseName}>{currentExercise?.name ?? ''}</div>
      <div className={styles.instruction}>{currentExercise?.instruction ?? ''}</div>

      <div className={styles.progressArea}>
        <HealthBar value={progress} level="good" label="PROGRESS" showValue={false} />
      </div>
    </div>
  );
}
