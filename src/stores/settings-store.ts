import { create } from 'zustand';
import type { AppSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/utils/constants';

interface SettingsStore {
  readonly settings: AppSettings;
  readonly updateSettings: (partial: Partial<AppSettings>) => void;
  readonly resetSettings: () => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  settings: DEFAULT_SETTINGS,

  updateSettings: (partial) =>
    set((state) => ({
      ...state,
      settings: { ...state.settings, ...partial },
    })),

  resetSettings: () =>
    set((state) => ({ ...state, settings: DEFAULT_SETTINGS })),
}));
