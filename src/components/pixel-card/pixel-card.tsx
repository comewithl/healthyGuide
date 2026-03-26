import { type ReactNode } from 'react';
import styles from './pixel-card.module.css';

interface PixelCardProps {
  readonly title?: string;
  readonly highlighted?: boolean;
  readonly compact?: boolean;
  readonly headerRight?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
}

export function PixelCard({
  title,
  highlighted = false,
  compact = false,
  headerRight,
  className = '',
  children,
}: PixelCardProps) {
  const highlightClass = highlighted ? styles.highlighted : '';
  const compactClass = compact ? styles.compact : '';

  return (
    <div className={`${styles.pixelCard} ${highlightClass} ${compactClass} ${className}`.trim()}>
      {title && (
        <div className={styles.header}>
          <span className={styles.title}>{title}</span>
          {headerRight}
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </div>
  );
}
