import { useState, useEffect, useCallback, useRef } from 'react';
import { PixelButton } from '@/components/pixel-button';
import { HealthBar } from '@/components/health-bar';
import { useGameStore } from '@/stores/game-store';
import { useCamera } from '@/hooks/use-camera';
import { usePostureDetection } from '@/features/posture-detection';
import { usePostureStore } from '@/stores/posture-store';
import { useI18n } from '@/hooks/use-i18n';
import styles from './pose-master.module.css';

interface PoseMasterProps {
  readonly onEnd: () => void;
}

type PoseAction = 'neck-left' | 'neck-right' | 'arms-up' | 'lean-forward' | 'lean-back' | 'shoulders-shrug';

interface PoseChallenge {
  readonly action: PoseAction;
  readonly label: string;
  readonly labelZh: string;
  readonly icon: string;
  readonly detectFn: (a: PoseData) => boolean;
  readonly holdMs: number;
}

interface PoseData {
  readonly headTilt: number;
  readonly shoulderSymmetry: number;
  readonly trunkLean: number;
  readonly overallScore: number;
}

const CHALLENGES: readonly PoseChallenge[] = [
  {
    action: 'neck-left',
    label: 'Tilt head LEFT',
    labelZh: '头向左倾',
    icon: '<<',
    detectFn: (d) => d.headTilt < -18,
    holdMs: 2000,
  },
  {
    action: 'neck-right',
    label: 'Tilt head RIGHT',
    labelZh: '头向右倾',
    icon: '>>',
    detectFn: (d) => d.headTilt > 18,
    holdMs: 2000,
  },
  {
    action: 'lean-forward',
    label: 'Lean FORWARD',
    labelZh: '身体前倾',
    icon: 'VV',
    detectFn: (d) => d.trunkLean > 20,
    holdMs: 2000,
  },
  {
    action: 'lean-back',
    label: 'Sit up STRAIGHT',
    labelZh: '坐直身体',
    icon: '^^',
    detectFn: (d) => d.trunkLean < 5 && Math.abs(d.headTilt) < 8,
    holdMs: 2500,
  },
  {
    action: 'shoulders-shrug',
    label: 'SHRUG shoulders',
    labelZh: '耸肩',
    icon: '/\\',
    detectFn: (d) => d.shoulderSymmetry > 0.05,
    holdMs: 1500,
  },
  {
    action: 'neck-left',
    label: 'Neck stretch LEFT',
    labelZh: '颈部左拉伸',
    icon: '<<',
    detectFn: (d) => d.headTilt < -22,
    holdMs: 2500,
  },
  {
    action: 'neck-right',
    label: 'Neck stretch RIGHT',
    labelZh: '颈部右拉伸',
    icon: '>>',
    detectFn: (d) => d.headTilt > 22,
    holdMs: 2500,
  },
  {
    action: 'lean-back',
    label: 'Perfect posture!',
    labelZh: '完美坐姿!',
    icon: '**',
    detectFn: (d) => d.overallScore > 85 && Math.abs(d.headTilt) < 6,
    holdMs: 3000,
  },
];

const XP_REWARD = 25;

export function PoseMaster({ onEnd }: PoseMasterProps) {
  const { t, language } = useI18n();
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isDetected, setIsDetected] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalCompleted, setTotalCompleted] = useState(0);

  const holdStartRef = useRef<number | null>(null);

  const { stream, isActive, startCamera, stopCamera } = useCamera();
  const { addXp, endGame } = useGameStore();
  const { currentAnalysis } = usePostureStore();

  // Start posture detection for the game
  usePostureDetection({
    stream,
    enabled: phase === 'playing' && isActive,
  });

  const challenge = CHALLENGES[challengeIdx];

  // Round timer (8s per challenge)
  useEffect(() => {
    if (phase !== 'playing') return;

    setTimeLeft(8);
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          // Time's up, skip
          setCombo(0);
          setChallengeIdx((i) => {
            if (i >= CHALLENGES.length - 1) {
              setPhase('done');
              return i;
            }
            return i + 1;
          });
          setHoldProgress(0);
          holdStartRef.current = null;
          return 8;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, challengeIdx]);

  // Pose detection loop
  useEffect(() => {
    if (phase !== 'playing' || !currentAnalysis || !challenge) return;

    const poseData: PoseData = {
      headTilt: currentAnalysis.headTilt.value,
      shoulderSymmetry: currentAnalysis.shoulderSymmetry.value,
      trunkLean: currentAnalysis.trunkLean.value,
      overallScore: currentAnalysis.overallScore,
    };

    const detected = challenge.detectFn(poseData);
    setIsDetected(detected);

    if (detected) {
      if (!holdStartRef.current) {
        holdStartRef.current = Date.now();
      }
      const elapsed = Date.now() - holdStartRef.current;
      const prog = Math.min(100, (elapsed / challenge.holdMs) * 100);
      setHoldProgress(prog);

      if (elapsed >= challenge.holdMs) {
        // Success!
        const points = 100 + combo * 20;
        setScore((s) => s + points);
        setCombo((c) => c + 1);
        setTotalCompleted((c) => c + 1);
        setHoldProgress(0);
        holdStartRef.current = null;

        setChallengeIdx((i) => {
          if (i >= CHALLENGES.length - 1) {
            setPhase('done');
            return i;
          }
          return i + 1;
        });
      }
    } else {
      holdStartRef.current = null;
      setHoldProgress(0);
    }
  }, [phase, currentAnalysis, challenge, combo]);

  const handleStart = useCallback(async () => {
    await startCamera();
    setChallengeIdx(0);
    setScore(0);
    setCombo(0);
    setHoldProgress(0);
    setTotalCompleted(0);
    setPhase('playing');
  }, [startCamera]);

  const handleFinish = useCallback(() => {
    stopCamera();
    addXp(XP_REWARD);
    endGame();
    onEnd();
  }, [stopCamera, addXp, endGame, onEnd]);

  const handleQuit = useCallback(() => {
    stopCamera();
    endGame();
    onEnd();
  }, [stopCamera, endGame, onEnd]);

  if (phase === 'ready') {
    return (
      <div className={styles.poseMaster}>
        <div className={styles.gameTitle}>POSE MASTER</div>
        <div className={styles.readyScreen}>
          <div className={styles.instructions}>
            {language === 'zh-CN'
              ? '用身体完成动作挑战!\n摄像头会识别你的动作\n保持姿势直到进度条满'
              : 'Complete pose challenges!\nCamera detects your moves\nHold the pose until bar fills'}
          </div>
          <PixelButton onClick={handleStart} size="large">
            {t('game.ready')}
          </PixelButton>
          <PixelButton onClick={() => { endGame(); onEnd(); }} variant="ghost" size="small">
            {t('set.back')}
          </PixelButton>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className={styles.poseMaster}>
        <div className={styles.readyScreen}>
          <div className={styles.resultTitle}>{t('game.complete')}</div>
          <div className={styles.resultScore}>{score}</div>
          <div className={styles.resultDetail}>
            {totalCompleted}/{CHALLENGES.length}{' '}
            {language === 'zh-CN' ? '个动作完成' : 'poses completed'}
          </div>
          <div className={styles.resultXp}>+{XP_REWARD} XP</div>
          <PixelButton onClick={handleFinish}>{t('game.done')}</PixelButton>
        </div>
      </div>
    );
  }

  const challengeLabel = language === 'zh-CN' ? challenge?.labelZh : challenge?.label;

  return (
    <div className={styles.poseMaster}>
      <div className={styles.gameHeader}>
        <span className={styles.gameTitle}>POSE MASTER</span>
        <span className={styles.timerBadge}>{timeLeft}s</span>
        <PixelButton onClick={handleQuit} variant="ghost" size="small">
          [QUIT]
        </PixelButton>
      </div>

      {/* Challenge display */}
      <div className={`${styles.challengeCard} ${isDetected ? styles.detected : ''}`}>
        <div className={styles.challengeIcon}>{challenge?.icon}</div>
        <div className={styles.challengeLabel}>{challengeLabel}</div>
        <div className={styles.challengeHint}>
          {isDetected
            ? (language === 'zh-CN' ? '保持住!' : 'Hold it!')
            : (language === 'zh-CN' ? '移动身体...' : 'Move your body...')}
        </div>
      </div>

      {/* Hold progress */}
      <div className={styles.holdBar}>
        <HealthBar
          value={holdProgress}
          level={holdProgress > 60 ? 'good' : holdProgress > 30 ? 'warning' : 'poor'}
          label={isDetected ? 'HOLD' : 'WAIT'}
          showValue
        />
      </div>

      {/* Score row */}
      <div className={styles.scoreRow}>
        <span>{t('game.score')}: {score}</span>
        <span>{t('game.combo')}: x{combo}</span>
      </div>

      {/* Progress dots */}
      <div className={styles.progressDots}>
        {CHALLENGES.map((_, i) => (
          <div
            key={i}
            className={`${styles.dot} ${i < challengeIdx ? styles.dotDone : ''} ${i === challengeIdx ? styles.dotCurrent : ''}`}
          />
        ))}
      </div>
    </div>
  );
}
