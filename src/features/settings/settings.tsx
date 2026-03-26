import { useCallback } from 'react';
import { PixelCard } from '@/components/pixel-card';
import { PixelButton } from '@/components/pixel-button';
import { useSettingsStore } from '@/stores/settings-store';
import { useI18n } from '@/hooks/use-i18n';
import type { AppSettings, ThemeId } from '@/types';
import styles from './settings.module.css';

interface SettingsPageProps {
  readonly onBack: () => void;
}

function Toggle({ value, onChange }: { readonly value: boolean; readonly onChange: (v: boolean) => void }) {
  return (
    <div
      className={`${styles.toggle} ${value ? styles.toggleOn : ''}`}
      onClick={() => onChange(!value)}
      role="switch"
      aria-checked={value}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onChange(!value)}
    />
  );
}

interface ThemeOption {
  readonly id: ThemeId;
  readonly label: string;
  readonly colors: readonly [string, string, string, string];
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { id: 'gameboy-green', label: 'GB GREEN', colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
  { id: 'gameboy-gray', label: 'GB GRAY', colors: ['#1b1b1b', '#555555', '#a8a8a8', '#d0d0d0'] },
  { id: 'nes-dark', label: 'NES DARK', colors: ['#0c0c1e', '#2c2c54', '#6c5ce7', '#a29bfe'] },
  { id: 'snes-pastel', label: 'SNES', colors: ['#2d3436', '#4a5568', '#fab1a0', '#ffeaa7'] },
  { id: 'cyber-mint', label: 'CYBER', colors: ['#0a1a1a', '#1a3a3a', '#00e5a0', '#5cffca'] },
];

function ThemePicker({
  value,
  onChange,
}: {
  readonly value: ThemeId;
  readonly onChange: (id: ThemeId) => void;
}) {
  return (
    <div className={styles.themePicker}>
      {THEME_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          className={`${styles.themeCard} ${value === opt.id ? styles.themeCardActive : ''}`}
          onClick={() => onChange(opt.id)}
          title={opt.label}
          type="button"
        >
          <div className={styles.themeSwatches}>
            {opt.colors.map((c, i) => (
              <div
                key={i}
                className={styles.themeSwatch}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <span className={styles.themeLabel}>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}

export function SettingsPage({ onBack }: SettingsPageProps) {
  const { settings, updateSettings, resetSettings } = useSettingsStore();
  const { t } = useI18n();

  const handleUpdate = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      updateSettings({ [key]: value });
    },
    [updateSettings],
  );

  return (
    <div className={styles.settingsPage}>
      <div className={styles.header}>
        <PixelButton onClick={onBack} variant="ghost" size="small">
          {t('set.back')}
        </PixelButton>
        <span className={styles.title}>{t('set.title')}</span>
      </div>

      {/* Detection */}
      <PixelCard title={t('set.detection')} compact>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.postureCheck')}</span>
          <Toggle
            value={settings.postureCheckEnabled}
            onChange={(v) => handleUpdate('postureCheckEnabled', v)}
          />
        </div>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.checkMode')}</span>
          <select
            className={styles.pixelSelect}
            value={settings.postureCheckMode}
            onChange={(e) => handleUpdate('postureCheckMode', e.target.value as 'realtime' | 'lowpower')}
          >
            <option value="realtime">{t('set.modeRealtime')}</option>
            <option value="lowpower">{t('set.modeLowPower')}</option>
          </select>
        </div>
        {settings.postureCheckMode === 'lowpower' && (
          <div className={styles.settingRow}>
            <span className={styles.settingLabel}>{t('set.checkInterval')}</span>
            <div className={styles.settingValue}>
              <input
                type="range"
                min={5}
                max={30}
                step={5}
                value={settings.postureLowPowerInterval}
                onChange={(e) => handleUpdate('postureLowPowerInterval', Number(e.target.value))}
                className={styles.slider}
              />
              <span className={styles.valueDisplay}>{settings.postureLowPowerInterval}s</span>
            </div>
          </div>
        )}
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.sensitivity')}</span>
          <select
            className={styles.pixelSelect}
            value={settings.postureSensitivity}
            onChange={(e) => handleUpdate('postureSensitivity', e.target.value as AppSettings['postureSensitivity'])}
          >
            <option value="low">{t('set.sensLow')}</option>
            <option value="medium">{t('set.sensMed')}</option>
            <option value="high">{t('set.sensHigh')}</option>
          </select>
        </div>
      </PixelCard>

      {/* Avatar */}
      <PixelCard title={t('set.avatar')} compact>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.avatarOn')}</span>
          <Toggle
            value={settings.useVirtualAvatar}
            onChange={(v) => handleUpdate('useVirtualAvatar', v)}
          />
        </div>
      </PixelCard>

      {/* Timer */}
      <PixelCard title={t('set.timer')} compact>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.breakReminder')}</span>
          <div className={styles.settingValue}>
            <input
              type="range"
              min={15}
              max={90}
              step={5}
              value={settings.sittingReminderMinutes}
              onChange={(e) => handleUpdate('sittingReminderMinutes', Number(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.valueDisplay}>{settings.sittingReminderMinutes}m</span>
          </div>
        </div>
      </PixelCard>

      {/* Sound */}
      <PixelCard title={t('set.sound')} compact>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.sound')}</span>
          <Toggle
            value={settings.soundEnabled}
            onChange={(v) => handleUpdate('soundEnabled', v)}
          />
        </div>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.volume')}</span>
          <div className={styles.settingValue}>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={settings.soundVolume}
              onChange={(e) => handleUpdate('soundVolume', Number(e.target.value))}
              className={styles.slider}
              disabled={!settings.soundEnabled}
            />
            <span className={styles.valueDisplay}>{Math.round(settings.soundVolume * 100)}%</span>
          </div>
        </div>
      </PixelCard>

      {/* Notifications */}
      <PixelCard title={t('set.notifications')} compact>
        <div className={styles.settingRow}>
          <span className={styles.settingLabel}>{t('set.notifications')}</span>
          <Toggle
            value={settings.notificationsEnabled}
            onChange={(v) => handleUpdate('notificationsEnabled', v)}
          />
        </div>
      </PixelCard>

      {/* Language */}
      <PixelCard title={t('set.language')} compact>
        <div className={styles.langPicker}>
          <button
            className={`${styles.langBtn} ${settings.language === 'en' ? styles.langBtnActive : ''}`}
            onClick={() => handleUpdate('language', 'en')}
            type="button"
          >
            EN
          </button>
          <button
            className={`${styles.langBtn} ${settings.language === 'zh-CN' ? styles.langBtnActive : ''}`}
            onClick={() => handleUpdate('language', 'zh-CN')}
            type="button"
          >
            中文
          </button>
        </div>
      </PixelCard>

      {/* Theme */}
      <PixelCard title={t('set.theme')} compact>
        <ThemePicker
          value={settings.theme}
          onChange={(id) => handleUpdate('theme', id)}
        />
      </PixelCard>

      {/* Reset */}
      <PixelButton onClick={resetSettings} variant="danger" size="small">
        {t('set.reset')}
      </PixelButton>

      <div className={styles.version}>HealthyGuide v0.1.0</div>
    </div>
  );
}
