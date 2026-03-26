import { LEVEL_THRESHOLDS } from '@/utils/constants';
import styles from './xp-bar.module.css';

interface XPBarProps {
  readonly xp: number;
  readonly level: number;
  readonly className?: string;
}

function getXpForLevel(level: number): { current: number; next: number } {
  const currentThreshold = LEVEL_THRESHOLDS[level] ?? 0;
  const nextThreshold = LEVEL_THRESHOLDS[level + 1] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] ?? 10500;
  return { current: currentThreshold, next: nextThreshold };
}

export function XPBar({ xp, level, className = '' }: XPBarProps) {
  const { current, next } = getXpForLevel(level);
  const progressXp = xp - current;
  const neededXp = next - current;
  const percentage = neededXp > 0 ? Math.min(100, (progressXp / neededXp) * 100) : 100;

  return (
    <div className={`${styles.xpBar} ${className}`.trim()}>
      <div className={styles.levelInfo}>
        <span className={styles.levelBadge}>LV.{level}</span>
        <span className={styles.xpText}>
          {progressXp}/{neededXp} XP
        </span>
      </div>
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${percentage}%` }} />
        <div className={styles.segments}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className={styles.segment} />
          ))}
        </div>
      </div>
    </div>
  );
}
