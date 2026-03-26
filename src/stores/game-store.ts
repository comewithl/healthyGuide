import { create } from 'zustand';
import type { GameId, PlayerProgress, Achievement } from '@/types';
import { LEVEL_THRESHOLDS, XP_REWARDS } from '@/utils/constants';

interface GameStore {
  // State
  readonly activeGame: GameId | null;
  readonly progress: PlayerProgress;
  readonly isPlaying: boolean;

  // Actions
  readonly startGame: (gameId: GameId) => void;
  readonly endGame: () => void;
  readonly addXp: (amount: number) => void;
  readonly checkDailyLogin: () => void;
  readonly unlockAchievement: (achievementId: string) => void;
}

function calculateLevel(totalXp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalXp >= (LEVEL_THRESHOLDS[i] ?? 0)) {
      return i;
    }
  }
  return 0;
}

const DEFAULT_ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-session', name: 'First Steps', description: 'Complete your first session', unlockedAt: null, icon: '[1]' },
  { id: 'good-posture-10', name: 'Spine Master', description: 'Maintain good posture for 10 minutes', unlockedAt: null, icon: '[S]' },
  { id: 'streak-3', name: 'Hat Trick', description: '3-day login streak', unlockedAt: null, icon: '[3]' },
  { id: 'streak-7', name: 'Weekly Warrior', description: '7-day login streak', unlockedAt: null, icon: '[7]' },
  { id: 'game-master', name: 'Game Master', description: 'Play all 3 mini-games', unlockedAt: null, icon: '[G]' },
  { id: 'level-5', name: 'Rising Star', description: 'Reach level 5', unlockedAt: null, icon: '[*]' },
  { id: 'level-10', name: 'Health Champion', description: 'Reach level 10', unlockedAt: null, icon: '[C]' },
  { id: 'breaks-10', name: 'Break Taker', description: 'Take 10 breaks', unlockedAt: null, icon: '[B]' },
];

const DEFAULT_PROGRESS: PlayerProgress = {
  xp: 0,
  level: 0,
  totalXp: 0,
  streak: 0,
  lastActiveDate: '',
  achievements: DEFAULT_ACHIEVEMENTS,
};

export const useGameStore = create<GameStore>((set) => ({
  activeGame: null,
  progress: DEFAULT_PROGRESS,
  isPlaying: false,

  startGame: (gameId) =>
    set((state) => ({
      ...state,
      activeGame: gameId,
      isPlaying: true,
    })),

  endGame: () =>
    set((state) => ({
      ...state,
      activeGame: null,
      isPlaying: false,
    })),

  addXp: (amount) =>
    set((state) => {
      const newTotalXp = state.progress.totalXp + amount;
      const newLevel = calculateLevel(newTotalXp);
      return {
        ...state,
        progress: {
          ...state.progress,
          xp: newTotalXp,
          totalXp: newTotalXp,
          level: newLevel,
        },
      };
    }),

  checkDailyLogin: () =>
    set((state) => {
      const today = new Date().toISOString().split('T')[0] ?? '';
      if (state.progress.lastActiveDate === today) return state;

      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const newStreak = state.progress.lastActiveDate === yesterday
        ? state.progress.streak + 1
        : 1;

      const loginXp = XP_REWARDS.dailyLoginBase * newStreak;
      const newTotalXp = state.progress.totalXp + loginXp;
      const newLevel = calculateLevel(newTotalXp);

      return {
        ...state,
        progress: {
          ...state.progress,
          xp: newTotalXp,
          totalXp: newTotalXp,
          level: newLevel,
          streak: newStreak,
          lastActiveDate: today,
        },
      };
    }),

  unlockAchievement: (achievementId) =>
    set((state) => {
      const now = new Date().toISOString();
      const updated = state.progress.achievements.map((a) =>
        a.id === achievementId && !a.unlockedAt
          ? { ...a, unlockedAt: now }
          : a
      );
      return {
        ...state,
        progress: {
          ...state.progress,
          achievements: updated,
        },
      };
    }),
}));
