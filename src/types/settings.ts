/** App settings */
export interface AppSettings {
  readonly sittingReminderMinutes: number;
  readonly postureCheckEnabled: boolean;
  readonly postureCheckMode: 'realtime' | 'lowpower';
  readonly postureLowPowerInterval: number; // seconds between checks in low power mode
  readonly postureSensitivity: 'low' | 'medium' | 'high';
  readonly soundEnabled: boolean;
  readonly soundVolume: number;
  readonly notificationsEnabled: boolean;
  readonly autoStartEnabled: boolean;
  readonly selectedCameraId: string | null;
  readonly theme: ThemeId;
  readonly language: 'zh-CN' | 'en';
  readonly useVirtualAvatar: boolean;
}

export type ThemeId = 'gameboy-green' | 'gameboy-gray' | 'nes-dark' | 'snes-pastel' | 'cyber-mint';

/** Daily stats record */
export interface DailyStats {
  readonly date: string;
  readonly goodPostureMinutes: number;
  readonly poorPostureMinutes: number;
  readonly totalSittingMinutes: number;
  readonly breaksTaken: number;
  readonly gamesPlayed: number;
  readonly xpEarned: number;
}
