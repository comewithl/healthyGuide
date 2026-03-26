import { useState, useEffect, useCallback, useRef } from 'react';
import { PixelButton } from '@/components/pixel-button';
import { HealthBar } from '@/components/health-bar';
import { useGameStore } from '@/stores/game-store';
import { XP_REWARDS } from '@/utils/constants';
import type { StretchDirection } from '@/types';
import styles from './stretch-hero.module.css';

interface StretchHeroProps {
  readonly onEnd: () => void;
}

interface StretchCommand {
  readonly direction: StretchDirection;
  readonly label: string;
  readonly duration: number;
}

const COMMANDS: readonly StretchCommand[] = [
  { direction: 'up', label: 'STRETCH UP!', duration: 4000 },
  { direction: 'left', label: '<< LEAN LEFT', duration: 3000 },
  { direction: 'right', label: 'LEAN RIGHT >>', duration: 3000 },
  { direction: 'down', label: 'TOUCH TOES!', duration: 4000 },
  { direction: 'hold', label: '--- HOLD ---', duration: 5000 },
  { direction: 'up', label: 'ARMS UP!', duration: 3000 },
  { direction: 'left', label: 'NECK LEFT <<', duration: 3000 },
  { direction: 'right', label: '>> NECK RIGHT', duration: 3000 },
  { direction: 'hold', label: 'DEEP BREATH...', duration: 5000 },
  { direction: 'up', label: 'FINAL STRETCH!', duration: 4000 },
];

const TOTAL_DURATION = COMMANDS.reduce((sum, c) => sum + c.duration, 0);

export function StretchHero({ onEnd }: StretchHeroProps) {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [commandIndex, setCommandIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTimeRef = useRef(0);
  const { addXp, endGame } = useGameStore();

  const currentCommand = COMMANDS[commandIndex];

  const advanceCommand = useCallback(() => {
    if (commandIndex >= COMMANDS.length - 1) {
      setPhase('done');
      return;
    }
    setCommandIndex((i) => i + 1);
  }, [commandIndex]);

  // Progress timer
  useEffect(() => {
    if (phase !== 'playing') return;
    startTimeRef.current = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      setProgress(Math.min(100, (elapsed / TOTAL_DURATION) * 100));
    }, 100);

    return () => clearInterval(interval);
  }, [phase]);

  // Command timer
  useEffect(() => {
    if (phase !== 'playing' || !currentCommand) return;

    timerRef.current = setTimeout(() => {
      // Auto-advance if player held through the command
      if (isHolding) {
        setScore((s) => s + 100 + combo * 10);
        setCombo((c) => c + 1);
      } else {
        setCombo(0);
      }
      setIsHolding(false);
      advanceCommand();
    }, currentCommand.duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase, commandIndex, currentCommand, isHolding, combo, advanceCommand]);

  const handleStart = useCallback(() => {
    setPhase('playing');
    setCommandIndex(0);
    setScore(0);
    setCombo(0);
    setProgress(0);
  }, []);

  const handleHold = useCallback(() => {
    setIsHolding(true);
  }, []);

  const handleFinish = useCallback(() => {
    const xpEarned = XP_REWARDS.stretchHeroCompleted;
    addXp(xpEarned);
    endGame();
    onEnd();
  }, [addXp, endGame, onEnd]);

  if (phase === 'ready') {
    return (
      <div className={styles.stretchHero}>
        <div className={styles.gameTitle}>STRETCH HERO</div>
        <div className={styles.resultScreen}>
          <p>Follow the commands and hold the stretch!</p>
          <p>Press & hold SPACE or tap the button.</p>
          <PixelButton onClick={handleStart} size="large">
            START!
          </PixelButton>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className={styles.stretchHero}>
        <div className={styles.resultScreen}>
          <div className={styles.resultTitle}>GREAT JOB!</div>
          <div className={styles.resultScore}>{score}</div>
          <div className={styles.resultXp}>+{XP_REWARDS.stretchHeroCompleted} XP</div>
          <PixelButton onClick={handleFinish}>CONTINUE</PixelButton>
        </div>
      </div>
    );
  }

  return (
    <div
      className={styles.stretchHero}
      onMouseDown={handleHold}
      onMouseUp={() => setIsHolding(false)}
      onTouchStart={handleHold}
      onTouchEnd={() => setIsHolding(false)}
      onKeyDown={(e) => e.code === 'Space' && handleHold()}
      onKeyUp={(e) => e.code === 'Space' && setIsHolding(false)}
      tabIndex={0}
      role="application"
    >
      <div className={styles.gameHeader}>
        <span className={styles.gameTitle}>STRETCH HERO</span>
        <PixelButton onClick={handleFinish} variant="ghost" size="small">
          [QUIT]
        </PixelButton>
      </div>

      <div className={`${styles.commandDisplay} ${isHolding ? 'animate-pulse' : ''}`}>
        {currentCommand?.label ?? ''}
      </div>

      <div className={styles.scoreRow}>
        <span>SCORE: {score}</span>
        <span className={styles.comboText}>COMBO: x{combo}</span>
      </div>

      <div className={styles.progressBar}>
        <HealthBar value={progress} level="good" label="TIME" showValue={false} />
      </div>

      <PixelButton
        size="large"
        fullWidth
        onMouseDown={handleHold}
        onMouseUp={() => setIsHolding(false)}
      >
        {isHolding ? '>>> HOLDING <<<' : 'HOLD TO STRETCH'}
      </PixelButton>
    </div>
  );
}
