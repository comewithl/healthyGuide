import { useState, useCallback, useEffect } from 'react';
import { ScanlineOverlay } from '@/components/scanline-overlay';
import { PixelNotificationStack } from '@/components/pixel-notification';
import type { PixelNotificationData } from '@/components/pixel-notification';
import { Dashboard } from '@/features/dashboard';
import { GameLauncher, StretchHero, BreakQuest, EyeTrainer, PoseMaster } from '@/features/game-mode';
import { StatsDashboard } from '@/features/stats-dashboard';
import { SettingsPage } from '@/features/settings';
import { useGameStore } from '@/stores/game-store';
import { usePostureStore } from '@/stores/posture-store';
import { useTimerStore } from '@/stores/timer-store';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/hooks/use-i18n';
import { useDesktopNotification } from '@/hooks/use-desktop-notification';
import { TIMING } from '@/utils/constants';
import type { GameId } from '@/types';
import styles from './App.module.css';
import { isPermissionGranted, requestPermission } from '@tauri-apps/plugin-notification';

type Page = 'dashboard' | 'games' | 'stats' | 'settings';

const NAV_ITEMS: readonly { readonly id: Page; readonly labelKey: 'nav.home' | 'nav.game' | 'nav.stat' | 'nav.set' }[] = [
  { id: 'dashboard', labelKey: 'nav.home' },
  { id: 'games', labelKey: 'nav.game' },
  { id: 'stats', labelKey: 'nav.stat' },
  { id: 'settings', labelKey: 'nav.set' },
];

export function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [notifications, setNotifications] = useState<PixelNotificationData[]>([]);

  const { startGame, isPlaying, checkDailyLogin } = useGameStore();
  const { consecutiveBadSeconds, mascotState } = usePostureStore();
  const { showBreakReminder } = useTimerStore();
  const { send: sendDesktopNotification } = useDesktopNotification();

  // Apply theme to DOM
  useTheme();

  const { t } = useI18n();

  // Request notification permission on mount
  useEffect(() => {
    (async () => {
      const granted = await isPermissionGranted();
      if (!granted) {
        await requestPermission();
      }
    })();
  }, []);

  // Daily login check
  useEffect(() => {
    checkDailyLogin();
  }, [checkDailyLogin]);

  const addNotification = useCallback((type: PixelNotificationData['type'], title: string, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotifications((prev) => [...prev, { id, type, title, message, duration: 5000 }]);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Posture alert notification (in-app + desktop)
  useEffect(() => {
    if (consecutiveBadSeconds >= TIMING.poorPostureAlertSeconds && mascotState === 'slouching') {
      addNotification('warning', t('notify.postureAlert'), t('notify.postureAlertMsg'));
      sendDesktopNotification(t('notify.postureAlert'), t('notify.postureAlertMsg'));
    }
  }, [consecutiveBadSeconds, mascotState, t, sendDesktopNotification, addNotification]);

  // Break reminder notification
  useEffect(() => {
    if (showBreakReminder) {
      addNotification('alert', t('notify.breakTime'), t('notify.breakTimeMsg'));
      sendDesktopNotification(t('notify.breakTime'), t('notify.breakTimeMsg'));
    }
  }, [showBreakReminder, t, sendDesktopNotification, addNotification]);

  const handleStartGame = useCallback((gameId: GameId) => {
    startGame(gameId);
    setActiveGameId(gameId);
  }, [startGame]);

  const handleEndGame = useCallback(() => {
    setActiveGameId(null);
    setPage('dashboard');
  }, []);

  const handleNavigate = useCallback((target: string) => {
    setPage(target as Page);
  }, []);

  // Render active game
  if (isPlaying && activeGameId) {
    switch (activeGameId) {
      case 'stretch-hero':
        return <StretchHero onEnd={handleEndGame} />;
      case 'break-quest':
        return <BreakQuest onEnd={handleEndGame} />;
      case 'eye-trainer':
        return <EyeTrainer onEnd={handleEndGame} />;
      case 'pose-master':
        return <PoseMaster onEnd={handleEndGame} />;
    }
  }

  return (
    <div className={styles.app}>
      {/* Title bar */}
      <div className={styles.titleBar}>
        <span className={styles.titleText}>{t('app.title')}</span>
      </div>

      {/* Navigation */}
      <nav className={styles.navBar}>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`${styles.navItem} ${page === item.id ? styles.navItemActive : ''}`}
            onClick={() => setPage(item.id)}
          >
            {t(item.labelKey)}
          </button>
        ))}
      </nav>

      {/* Page content */}
      <div className={styles.pageContainer}>
        {page === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
        {page === 'games' && (
          <GameLauncher
            onBack={() => setPage('dashboard')}
            onStartGame={handleStartGame}
          />
        )}
        {page === 'stats' && <StatsDashboard onBack={() => setPage('dashboard')} />}
        {page === 'settings' && <SettingsPage onBack={() => setPage('dashboard')} />}
      </div>

      {/* Notifications */}
      <PixelNotificationStack
        notifications={notifications}
        onClose={removeNotification}
      />

      {/* CRT Scanline overlay */}
      <ScanlineOverlay />
    </div>
  );
}
