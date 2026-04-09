import { create } from 'zustand';
import type { PostureAnalysis, PostureLevel } from '@/types';
import type { MascotState } from '@/utils/constants';
import { TIMING } from '@/utils/constants';

interface PostureStore {
  // State
  readonly isDetecting: boolean;
  readonly isPersonPresent: boolean;
  readonly currentAnalysis: PostureAnalysis | null;
  readonly history: readonly PostureAnalysis[];
  readonly consecutiveBadSeconds: number;  // counts both poor AND warning seconds
  readonly consecutiveGoodSeconds: number;
  readonly mascotState: MascotState;

  // Actions
  readonly setDetecting: (detecting: boolean) => void;
  readonly setPersonPresent: (present: boolean) => void;
  readonly updateAnalysis: (analysis: PostureAnalysis) => void;
  readonly resetCounters: () => void;
  readonly setMascotState: (state: MascotState) => void;
}

function deriveMascotState(level: PostureLevel, goodSeconds: number, badSeconds: number): MascotState {
  if (badSeconds >= TIMING.poorPostureAlertSeconds) return 'slouching';
  if (level === 'good' && goodSeconds >= TIMING.goodPostureRewardMinutes * 60) return 'happy';
  return level === 'good' ? 'idle' : 'warning';
}

export const usePostureStore = create<PostureStore>((set) => ({
  isDetecting: false,
  isPersonPresent: true,
  currentAnalysis: null,
  history: [],
  consecutiveBadSeconds: 0,
  consecutiveGoodSeconds: 0,
  mascotState: 'idle',

  setDetecting: (detecting) =>
    set((state) => ({
      ...state,
      isDetecting: detecting,
      mascotState: detecting ? state.mascotState : 'sleeping',
    })),

  setPersonPresent: (present) =>
    set((state) => ({ ...state, isPersonPresent: present })),

  updateAnalysis: (analysis) =>
    set((state) => {
      const isGood = analysis.overallLevel === 'good';
      const isBad = analysis.overallLevel === 'poor' || analysis.overallLevel === 'warning';

      const newBadSeconds = isBad ? state.consecutiveBadSeconds + 1 : 0;
      const newGoodSeconds = isGood ? state.consecutiveGoodSeconds + 1 : 0;
      const mascotState = deriveMascotState(analysis.overallLevel, newGoodSeconds, newBadSeconds);

      const newHistory = [...state.history, analysis].slice(-100);

      return {
        ...state,
        currentAnalysis: analysis,
        history: newHistory,
        consecutiveBadSeconds: newBadSeconds,
        consecutiveGoodSeconds: newGoodSeconds,
        mascotState,
      };
    }),

  resetCounters: () =>
    set((state) => ({
      ...state,
      consecutiveBadSeconds: 0,
      consecutiveGoodSeconds: 0,
    })),

  setMascotState: (mascotState) =>
    set((state) => ({ ...state, mascotState })),
}));