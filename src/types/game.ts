/** Game types */
export type GameId = 'stretch-hero' | 'break-quest' | 'eye-trainer' | 'pose-master';

export interface GameInfo {
  readonly id: GameId;
  readonly name: string;
  readonly description: string;
  readonly xpReward: number;
  readonly durationMinutes: number;
  readonly requiresCamera: boolean;
}

/** XP and leveling */
export interface PlayerProgress {
  readonly xp: number;
  readonly level: number;
  readonly totalXp: number;
  readonly streak: number;
  readonly lastActiveDate: string;
  readonly achievements: readonly Achievement[];
}

export interface Achievement {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly unlockedAt: string | null;
  readonly icon: string;
}

/** Stretch Hero */
export type StretchDirection = 'up' | 'down' | 'left' | 'right' | 'hold';

export interface StretchCommand {
  readonly direction: StretchDirection;
  readonly duration: number;
  readonly label: string;
}

/** Break Quest */
export interface QuestNode {
  readonly id: string;
  readonly text: string;
  readonly choices: readonly QuestChoice[];
  readonly activity?: string;
  readonly xpReward: number;
}

export interface QuestChoice {
  readonly text: string;
  readonly nextId: string;
}

/** Eye Trainer */
export interface EyeExercise {
  readonly name: string;
  readonly description: string;
  readonly durationSeconds: number;
  readonly pattern: 'circle' | 'horizontal' | 'vertical' | 'diagonal' | 'focus';
}
