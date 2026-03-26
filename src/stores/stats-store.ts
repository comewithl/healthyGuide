import { create } from 'zustand';
import type { DailyStats } from '@/types';

interface StatsStore {
  readonly dailyStats: readonly DailyStats[];
  readonly todayStats: DailyStats;

  readonly recordGoodPosture: (minutes: number) => void;
  readonly recordPoorPosture: (minutes: number) => void;
  readonly recordSitting: (minutes: number) => void;
  readonly recordBreak: () => void;
  readonly recordGamePlayed: () => void;
  readonly recordXp: (amount: number) => void;
  readonly loadStats: (stats: readonly DailyStats[]) => void;
}

function todayDateStr(): string {
  return new Date().toISOString().split('T')[0] ?? '';
}

function emptyStats(date: string): DailyStats {
  return {
    date,
    goodPostureMinutes: 0,
    poorPostureMinutes: 0,
    totalSittingMinutes: 0,
    breaksTaken: 0,
    gamesPlayed: 0,
    xpEarned: 0,
  };
}

export const useStatsStore = create<StatsStore>((set) => ({
  dailyStats: [],
  todayStats: emptyStats(todayDateStr()),

  recordGoodPosture: (minutes) =>
    set((state) => ({
      ...state,
      todayStats: {
        ...state.todayStats,
        goodPostureMinutes: state.todayStats.goodPostureMinutes + minutes,
      },
    })),

  recordPoorPosture: (minutes) =>
    set((state) => ({
      ...state,
      todayStats: {
        ...state.todayStats,
        poorPostureMinutes: state.todayStats.poorPostureMinutes + minutes,
      },
    })),

  recordSitting: (minutes) =>
    set((state) => ({
      ...state,
      todayStats: {
        ...state.todayStats,
        totalSittingMinutes: state.todayStats.totalSittingMinutes + minutes,
      },
    })),

  recordBreak: () =>
    set((state) => ({
      ...state,
      todayStats: {
        ...state.todayStats,
        breaksTaken: state.todayStats.breaksTaken + 1,
      },
    })),

  recordGamePlayed: () =>
    set((state) => ({
      ...state,
      todayStats: {
        ...state.todayStats,
        gamesPlayed: state.todayStats.gamesPlayed + 1,
      },
    })),

  recordXp: (amount) =>
    set((state) => ({
      ...state,
      todayStats: {
        ...state.todayStats,
        xpEarned: state.todayStats.xpEarned + amount,
      },
    })),

  loadStats: (stats) =>
    set((state) => {
      const today = todayDateStr();
      const todayRecord = stats.find((s) => s.date === today);
      return {
        ...state,
        dailyStats: stats,
        todayStats: todayRecord ?? emptyStats(today),
      };
    }),
}));
