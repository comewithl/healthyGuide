/** Supported locale identifiers */
export type Locale = 'zh-CN' | 'en';

/** Flat translation keys */
export interface Translations {
  // Nav
  'nav.home': string;
  'nav.game': string;
  'nav.stat': string;
  'nav.set': string;
  'app.title': string;

  // Dashboard
  'dash.postureScore': string;
  'dash.start': string;
  'dash.stop': string;
  'dash.break': string;
  'dash.games': string;
  'dash.sittingTime': string;
  'dash.breakReminder': string;
  'dash.continuousSitting': string;
  'dash.loadingModel': string;
  'dash.headTilt': string;
  'dash.shoulders': string;
  'dash.trunkLean': string;
  'dash.overall': string;
  'dash.postureMetrics': string;
  'dash.cameraError': string;

  // Settings
  'set.title': string;
  'set.back': string;
  'set.detection': string;
  'set.postureCheck': string;
  'set.checkMode': string;
  'set.modeRealtime': string;
  'set.modeLowPower': string;
  'set.checkInterval': string;
  'set.sensitivity': string;
  'set.sensLow': string;
  'set.sensMed': string;
  'set.sensHigh': string;
  'set.timer': string;
  'set.breakReminder': string;
  'set.sound': string;
  'set.volume': string;
  'set.notifications': string;
  'set.theme': string;
  'set.language': string;
  'set.reset': string;
  'set.avatar': string;
  'set.avatarOn': string;

  // Games
  'game.launcher.title': string;
  'game.launcher.back': string;
  'game.launcher.play': string;
  'game.stretchHero': string;
  'game.stretchHeroDesc': string;
  'game.breakQuest': string;
  'game.breakQuestDesc': string;
  'game.eyeTrainer': string;
  'game.eyeTrainerDesc': string;
  'game.poseMaster': string;
  'game.poseMasterDesc': string;
  'game.score': string;
  'game.combo': string;
  'game.complete': string;
  'game.xpEarned': string;
  'game.done': string;
  'game.ready': string;

  // Stats
  'stat.title': string;
  'stat.back': string;
  'stat.today': string;
  'stat.goodPosture': string;
  'stat.poorPosture': string;
  'stat.totalSitting': string;
  'stat.breaksTaken': string;
  'stat.gamesPlayed': string;
  'stat.achievements': string;

  // Notifications
  'notify.postureAlert': string;
  'notify.postureAlertMsg': string;
  'notify.breakTime': string;
  'notify.breakTimeMsg': string;
}

export type TranslationKey = keyof Translations;
