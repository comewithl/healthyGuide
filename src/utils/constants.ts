import type { AppSettings, GameInfo } from '@/types';

/** Posture detection thresholds */
export const POSTURE_THRESHOLDS = {
  headTilt: { good: 15, warning: 25 },
  shoulderSymmetry: { good: 0.03, warning: 0.06 },
  trunkLean: { good: 10, warning: 20 },
} as const;

/** Posture scoring weights */
export const POSTURE_WEIGHTS = {
  headTilt: 0.4,
  shoulderSymmetry: 0.3,
  trunkLean: 0.3,
} as const;

/** Camera settings */
export const CAMERA_CONFIG = {
  width: 640,
  height: 480,
  targetFps: 15,
  frameInterval: 1000 / 15,
} as const;

/** Timing constants */
export const TIMING = {
  poorPostureAlertSeconds: 30,
  goodPostureRewardMinutes: 5,
  defaultSittingReminderMinutes: 45,
  waterReminderMinutes: 60,
  slidingWindowSize: 5,
} as const;

/** XP rewards */
export const XP_REWARDS = {
  goodPosturePerMinute: 1,
  breakCompleted: 10,
  stretchHeroCompleted: 30,
  breakQuestCompleted: 20,
  eyeTrainerCompleted: 15,
  dailyLoginBase: 5,
} as const;

/** Level thresholds */
export const LEVEL_THRESHOLDS = [
  0, 50, 150, 300, 500, 750, 1050, 1400, 1800, 2250,
  2750, 3300, 3900, 4550, 5250, 6000, 6800, 7650, 8550, 9500, 10500,
] as const;

/** Default settings */
export const DEFAULT_SETTINGS: AppSettings = {
  sittingReminderMinutes: 45,
  postureCheckEnabled: true,
  postureCheckMode: 'realtime',
  postureLowPowerInterval: 10,
  postureSensitivity: 'medium',
  soundEnabled: true,
  soundVolume: 0.5,
  notificationsEnabled: true,
  autoStartEnabled: false,
  selectedCameraId: null,
  theme: 'gameboy-green',
  language: 'zh-CN',
  useVirtualAvatar: true,
} as const;

/** Game definitions */
export const GAMES: readonly GameInfo[] = [
  {
    id: 'stretch-hero',
    name: 'Stretch Hero',
    description: 'Follow rhythm commands to stretch your body!',
    xpReward: 30,
    durationMinutes: 3,
    requiresCamera: true,
  },
  {
    id: 'break-quest',
    name: 'Break Quest',
    description: 'A pixel adventure that gets you moving!',
    xpReward: 20,
    durationMinutes: 5,
    requiresCamera: false,
  },
  {
    id: 'eye-trainer',
    name: 'Eye Trainer',
    description: 'Follow the pixel ball to relax your eyes!',
    xpReward: 15,
    durationMinutes: 2,
    requiresCamera: false,
  },
  {
    id: 'pose-master',
    name: 'Pose Master',
    description: 'Draw shapes & do stretches with your body!',
    xpReward: 25,
    durationMinutes: 3,
    requiresCamera: true,
  },
] as const;

/** Mascot states */
export const MASCOT_STATES = ['idle', 'happy', 'warning', 'slouching', 'exercising', 'sleeping'] as const;
export type MascotState = typeof MASCOT_STATES[number];
