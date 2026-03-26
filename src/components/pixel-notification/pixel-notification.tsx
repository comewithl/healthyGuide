import { useState, useEffect, useCallback } from 'react';
import styles from './pixel-notification.module.css';

export type NotificationType = 'info' | 'warning' | 'alert' | 'achievement';

export interface PixelNotificationData {
  readonly id: string;
  readonly type: NotificationType;
  readonly title: string;
  readonly message: string;
  readonly duration?: number;
}

interface PixelNotificationItemProps {
  readonly data: PixelNotificationData;
  readonly onClose: (id: string) => void;
}

function PixelNotificationItem({ data, onClose }: PixelNotificationItemProps) {
  const [closing, setClosing] = useState(false);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => onClose(data.id), 300);
  }, [data.id, onClose]);

  useEffect(() => {
    if (data.duration && data.duration > 0) {
      const timer = setTimeout(handleClose, data.duration);
      return () => clearTimeout(timer);
    }
  }, [data.duration, handleClose]);

  return (
    <div
      className={`${styles.notification} ${styles[data.type]} ${closing ? styles.closing : ''}`.trim()}
      role="alert"
    >
      <div className={styles.header}>
        <span className={styles.title}>{data.title}</span>
        <button className={styles.closeBtn} onClick={handleClose} aria-label="Close">
          x
        </button>
      </div>
      <div className={styles.message}>{data.message}</div>
    </div>
  );
}

interface PixelNotificationStackProps {
  readonly notifications: readonly PixelNotificationData[];
  readonly onClose: (id: string) => void;
}

export function PixelNotificationStack({
  notifications,
  onClose,
}: PixelNotificationStackProps) {
  if (notifications.length === 0) return null;

  return (
    <div className={styles.stack}>
      {notifications.map((n) => (
        <PixelNotificationItem key={n.id} data={n} onClose={onClose} />
      ))}
    </div>
  );
}
