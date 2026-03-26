import { useRef, useEffect } from 'react';
import { PixelCard } from '@/components/pixel-card';
import { PixelButton } from '@/components/pixel-button';
import { useStatsStore } from '@/stores/stats-store';
import { useGameStore } from '@/stores/game-store';
import styles from './stats-dashboard.module.css';

interface StatsDashboardProps {
  readonly onBack: () => void;
}

function drawPostureChart(canvas: HTMLCanvasElement, good: number, poor: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#0f380f';
  ctx.fillRect(0, 0, w, h);

  // Grid
  ctx.strokeStyle = '#1a4a1a';
  for (let y = 0; y < h; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const total = good + poor || 1;
  const goodRatio = good / total;
  const poorRatio = poor / total;

  // Bar chart
  const barWidth = 60;
  const gap = 40;
  const startX = (w - barWidth * 2 - gap) / 2;

  // Good posture bar
  const goodH = goodRatio * (h - 30);
  ctx.fillStyle = '#33cc33';
  ctx.fillRect(startX, h - 20 - goodH, barWidth, goodH);
  ctx.fillStyle = '#9bbc0f';
  ctx.font = '8px monospace';
  ctx.fillText('GOOD', startX + 10, h - 6);

  // Poor posture bar
  const poorH = poorRatio * (h - 30);
  ctx.fillStyle = '#cc3333';
  ctx.fillRect(startX + barWidth + gap, h - 20 - poorH, barWidth, poorH);
  ctx.fillStyle = '#9bbc0f';
  ctx.fillText('POOR', startX + barWidth + gap + 10, h - 6);

  // Percentage labels
  ctx.fillStyle = '#c8e84f';
  ctx.fillText(`${Math.round(goodRatio * 100)}%`, startX + 10, h - 24 - goodH);
  ctx.fillText(`${Math.round(poorRatio * 100)}%`, startX + barWidth + gap + 10, h - 24 - poorH);
}

export function StatsDashboard({ onBack }: StatsDashboardProps) {
  const { todayStats } = useStatsStore();
  const { progress } = useGameStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      drawPostureChart(canvas, todayStats.goodPostureMinutes, todayStats.poorPostureMinutes);
    }
  }, [todayStats.goodPostureMinutes, todayStats.poorPostureMinutes]);

  return (
    <div className={styles.statsPage}>
      <div className={styles.header}>
        <PixelButton onClick={onBack} variant="ghost" size="small">
          {'<< BACK'}
        </PixelButton>
        <span className={styles.title}>STATS</span>
      </div>

      {/* Streak */}
      <PixelCard title="STREAK" compact>
        <div className={styles.streakDisplay}>
          <div className={styles.streakNumber}>{progress.streak}</div>
          <div className={styles.streakLabel}>DAY STREAK</div>
        </div>
      </PixelCard>

      {/* Today's stats */}
      <PixelCard title="TODAY" compact>
        <div className={styles.todaySummary}>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Good Posture</span>
            <span className={styles.statValue}>{todayStats.goodPostureMinutes}m</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Poor Posture</span>
            <span className={styles.statValue}>{todayStats.poorPostureMinutes}m</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>Breaks</span>
            <span className={styles.statValue}>{todayStats.breaksTaken}</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statLabel}>XP Earned</span>
            <span className={styles.statValue}>{todayStats.xpEarned}</span>
          </div>
        </div>
      </PixelCard>

      {/* Chart */}
      <PixelCard title="POSTURE RATIO" compact>
        <div className={styles.chartArea}>
          <canvas
            ref={canvasRef}
            width={280}
            height={120}
            className={styles.chartCanvas}
          />
        </div>
      </PixelCard>

      {/* Achievements */}
      <PixelCard title="ACHIEVEMENTS" compact>
        <div className={styles.achievementsGrid}>
          {progress.achievements.map((a) => (
            <div key={a.id} className={styles.achievementItem}>
              <div className={`${styles.achievementIcon} ${a.unlockedAt ? styles.unlocked : styles.locked}`}>
                {a.icon}
              </div>
              <span className={styles.achievementName}>{a.name}</span>
            </div>
          ))}
        </div>
      </PixelCard>
    </div>
  );
}
