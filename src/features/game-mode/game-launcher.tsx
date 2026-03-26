import { PixelCard } from '@/components/pixel-card';
import { PixelButton } from '@/components/pixel-button';
import { useGameStore } from '@/stores/game-store';
import { useI18n } from '@/hooks/use-i18n';
import { GAMES } from '@/utils/constants';
import type { GameId, TranslationKey } from '@/types';
import styles from './game-launcher.module.css';

const GAME_ICONS: Record<GameId, string> = {
  'stretch-hero': '[SH]',
  'break-quest': '[BQ]',
  'eye-trainer': '[ET]',
  'pose-master': '[PM]',
};

const GAME_NAME_KEYS: Record<GameId, TranslationKey> = {
  'stretch-hero': 'game.stretchHero',
  'break-quest': 'game.breakQuest',
  'eye-trainer': 'game.eyeTrainer',
  'pose-master': 'game.poseMaster',
};

const GAME_DESC_KEYS: Record<GameId, TranslationKey> = {
  'stretch-hero': 'game.stretchHeroDesc',
  'break-quest': 'game.breakQuestDesc',
  'eye-trainer': 'game.eyeTrainerDesc',
  'pose-master': 'game.poseMasterDesc',
};

interface GameLauncherProps {
  readonly onBack: () => void;
  readonly onStartGame: (gameId: GameId) => void;
}

export function GameLauncher({ onBack, onStartGame }: GameLauncherProps) {
  const { isPlaying } = useGameStore();
  const { t } = useI18n();

  if (isPlaying) return null;

  return (
    <div className={styles.gameLauncher}>
      <div className={styles.header}>
        <PixelButton onClick={onBack} variant="ghost" size="small" className={styles.backBtn}>
          {t('game.launcher.back')}
        </PixelButton>
        <span className={styles.title}>{t('game.launcher.title')}</span>
      </div>

      <div className={styles.gameList}>
        {GAMES.map((game) => (
          <PixelCard
            key={game.id}
            className={styles.gameCard}
          >
            <div
              className={styles.gameCardInner}
              onClick={() => onStartGame(game.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onStartGame(game.id)}
            >
              <div className={styles.gameIcon}>{GAME_ICONS[game.id]}</div>
              <div className={styles.gameInfo}>
                <div className={styles.gameName}>{t(GAME_NAME_KEYS[game.id])}</div>
                <div className={styles.gameDesc}>{t(GAME_DESC_KEYS[game.id])}</div>
                <div className={styles.gameMeta}>
                  {game.durationMinutes}min | <span className={styles.xpBadge}>+{game.xpReward}XP</span>
                  {game.requiresCamera ? ' | CAM' : ''}
                </div>
              </div>
            </div>
          </PixelCard>
        ))}
      </div>
    </div>
  );
}
