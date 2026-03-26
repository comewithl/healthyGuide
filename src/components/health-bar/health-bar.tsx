import type { PostureLevel } from '@/types';
import styles from './health-bar.module.css';

interface HealthBarProps {
  readonly value: number;
  readonly maxValue?: number;
  readonly level?: PostureLevel;
  readonly label?: string;
  readonly showValue?: boolean;
  readonly className?: string;
}

export function HealthBar({
  value,
  maxValue = 100,
  level = 'good',
  label,
  showValue = true,
  className = '',
}: HealthBarProps) {
  const percentage = Math.min(100, Math.max(0, (value / maxValue) * 100));

  return (
    <div className={`${styles.healthBar} ${className}`.trim()}>
      <div
        className={`${styles.fill} ${styles[level]}`}
        style={{ width: `${percentage}%` }}
      />
      {label && <span className={styles.label}>{label}</span>}
      {showValue && (
        <span className={styles.value}>
          {Math.round(value)}/{maxValue}
        </span>
      )}
    </div>
  );
}
