import { useEffect, useCallback } from 'react';
import { PixelCard } from '@/components/pixel-card';
import { PixelButton } from '@/components/pixel-button';
import { HealthBar } from '@/components/health-bar';
import { XPBar } from '@/components/xp-bar';
import { Mascot } from '@/components/mascot';
import { CameraPreview } from '@/components/camera-preview';
import { PixelAvatar } from '@/components/pixel-avatar';
import { usePostureStore } from '@/stores/posture-store';
import { useTimerStore } from '@/stores/timer-store';
import { useGameStore } from '@/stores/game-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useCamera } from '@/hooks/use-camera';
import { usePostureDetection } from '@/features/posture-detection';
import { useI18n } from '@/hooks/use-i18n';
import { useDesktopNotification } from '@/hooks/use-desktop-notification';
import type { PostureLevel } from '@/types';
import styles from './dashboard.module.css';

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getLevelClass(level: PostureLevel): string {
  return styles[level] ?? '';
}

interface DashboardProps {
  readonly onNavigate: (page: string) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { stream, isActive, error: cameraError, startCamera, stopCamera } = useCamera();
  const { currentAnalysis, mascotState, isDetecting, setDetecting } = usePostureStore();
  const { sittingSeconds, isRunning, startTimer, tick, takeBreak, showBreakReminder, dismissReminder } = useTimerStore();
  const { progress } = useGameStore();
  const useAvatar = useSettingsStore((s) => s.settings.useVirtualAvatar);
  const { t } = useI18n();
  const { send: sendDesktopNotification } = useDesktopNotification();

  // Posture detection pipeline
  const { isReady: isWorkerReady, isPersonPresent, error: detectionError, fps } = usePostureDetection({
    stream,
    enabled: isDetecting && isActive,
  });

  // Sitting timer tick
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isRunning, tick]);

  const handleToggleCamera = useCallback(async () => {
    if (isActive) {
      stopCamera();
      setDetecting(false);
    } else {
      await startCamera();
      setDetecting(true);
      startTimer();
    }
  }, [isActive, startCamera, stopCamera, setDetecting, startTimer]);

  const handleTakeBreak = useCallback(() => {
    takeBreak();
    dismissReminder();
  }, [takeBreak, dismissReminder]);

  const score = currentAnalysis?.overallScore ?? 0;
  const level = currentAnalysis?.overallLevel ?? 'good';

  return (
    <div className={styles.dashboard}>
      {/* Top: Mascot + Status */}
      <div className={styles.topSection}>
        <div className={styles.mascotArea}>
          <Mascot state={mascotState} size={96} />
        </div>
        <div className={styles.statusArea}>
          <div className={styles.scoreDisplay}>
            {isDetecting ? Math.round(score) : '--'}
          </div>
          <div className={styles.scoreLabel}>{t('dash.postureScore')}</div>
          <HealthBar
            value={score}
            level={level}
            label="HP"
            showValue={isDetecting}
          />
        </div>
      </div>

      {/* Camera / Avatar */}
      <div className={styles.cameraSection}>
        {useAvatar ? (
          <PixelAvatar
            analysis={currentAnalysis}
            isActive={isActive && isDetecting}
            isPersonPresent={isPersonPresent}
            width={280}
            height={210}
          />
        ) : (
          <CameraPreview
            stream={stream}
            isActive={isActive && isDetecting}
            width={280}
            height={210}
          />
        )}
        {isDetecting && (
          <div className={styles.cameraStatus}>
            {cameraError
              ? `${t('dash.cameraError')}: ${cameraError}`
              : detectionError
                ? `${t('dash.cameraError')}: ${detectionError}`
                : !isWorkerReady
                  ? '初始化中...'
                  : `${fps} FPS | ${currentAnalysis ? '✓' : '等待数据'}`}
          </div>
        )}
      </div>

      {/* Metrics */}
      {currentAnalysis && (
        <PixelCard title={t('dash.postureMetrics')} compact>
          <div className={styles.metricsGrid}>
            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>{t('dash.headTilt')}</span>
              <span className={`${styles.metricValue} ${getLevelClass(currentAnalysis.headTilt.level)}`}>
                {currentAnalysis.headTilt.value.toFixed(1)}deg
              </span>
            </div>
            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>{t('dash.shoulders')}</span>
              <span className={`${styles.metricValue} ${getLevelClass(currentAnalysis.shoulderSymmetry.level)}`}>
                {(currentAnalysis.shoulderSymmetry.value * 100).toFixed(1)}%
              </span>
            </div>
            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>{t('dash.trunkLean')}</span>
              <span className={`${styles.metricValue} ${getLevelClass(currentAnalysis.trunkLean.level)}`}>
                {currentAnalysis.trunkLean.value.toFixed(1)}deg
              </span>
            </div>
            <div className={styles.metricItem}>
              <span className={styles.metricLabel}>{t('dash.overall')}</span>
              <span className={`${styles.metricValue} ${getLevelClass(level)}`}>
                {level.toUpperCase()}
              </span>
            </div>
          </div>
        </PixelCard>
      )}

      {/* Timer */}
      <PixelCard title={t('dash.sittingTime')} compact>
        <div className={styles.timerSection}>
          <div className={styles.timerDisplay}>{formatTime(sittingSeconds)}</div>
          <div className={styles.timerLabel}>
            {showBreakReminder ? t('dash.breakReminder') : t('dash.continuousSitting')}
          </div>
        </div>
      </PixelCard>

      {/* Actions */}
      <div className={styles.actionsRow}>
        <PixelButton onClick={handleToggleCamera} size="small">
          {isActive ? t('dash.stop') : t('dash.start')}
        </PixelButton>
        <PixelButton onClick={handleTakeBreak} variant="secondary" size="small">
          {t('dash.break')}
        </PixelButton>
        <PixelButton onClick={() => onNavigate('games')} variant="secondary" size="small">
          {t('dash.games')}
        </PixelButton>
        <PixelButton onClick={() => sendDesktopNotification('HealthyGuide', 'Desktop notification test! 你看到了吗?')} variant="secondary" size="small">
          测试通知
        </PixelButton>
      </div>

      {/* XP Bar */}
      <div className={styles.bottomSection}>
        <XPBar xp={progress.totalXp} level={progress.level} />
      </div>
    </div>
  );
}
