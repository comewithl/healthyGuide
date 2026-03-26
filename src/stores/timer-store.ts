import { create } from 'zustand';
import { TIMING } from '@/utils/constants';

interface TimerStore {
  // State
  readonly sittingSeconds: number;
  readonly reminderIntervalMinutes: number;
  readonly isRunning: boolean;
  readonly isPaused: boolean;
  readonly lastBreakTime: number | null;
  readonly showBreakReminder: boolean;

  // Actions
  readonly tick: () => void;
  readonly startTimer: () => void;
  readonly pauseTimer: () => void;
  readonly resumeTimer: () => void;
  readonly resetTimer: () => void;
  readonly takeBreak: () => void;
  readonly dismissReminder: () => void;
  readonly setReminderInterval: (minutes: number) => void;
}

export const useTimerStore = create<TimerStore>((set) => ({
  sittingSeconds: 0,
  reminderIntervalMinutes: TIMING.defaultSittingReminderMinutes,
  isRunning: false,
  isPaused: false,
  lastBreakTime: null,
  showBreakReminder: false,

  tick: () =>
    set((state) => {
      if (!state.isRunning || state.isPaused) return state;

      const newSeconds = state.sittingSeconds + 1;
      const reminderSeconds = state.reminderIntervalMinutes * 60;
      const shouldRemind = newSeconds > 0 && newSeconds % reminderSeconds === 0;

      return {
        ...state,
        sittingSeconds: newSeconds,
        showBreakReminder: shouldRemind ? true : state.showBreakReminder,
      };
    }),

  startTimer: () =>
    set((state) => ({ ...state, isRunning: true, isPaused: false })),

  pauseTimer: () =>
    set((state) => ({ ...state, isPaused: true })),

  resumeTimer: () =>
    set((state) => ({ ...state, isPaused: false })),

  resetTimer: () =>
    set((state) => ({
      ...state,
      sittingSeconds: 0,
      showBreakReminder: false,
    })),

  takeBreak: () =>
    set((state) => ({
      ...state,
      sittingSeconds: 0,
      showBreakReminder: false,
      lastBreakTime: Date.now(),
    })),

  dismissReminder: () =>
    set((state) => ({ ...state, showBreakReminder: false })),

  setReminderInterval: (minutes) =>
    set((state) => ({ ...state, reminderIntervalMinutes: minutes })),
}));
