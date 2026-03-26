import { useCallback } from 'react';
import { useSettingsStore } from '@/stores/settings-store';
import { en } from '@/i18n/en';
import { zhCN } from '@/i18n/zh-CN';
import type { TranslationKey, Translations } from '@/types/i18n';

const LOCALE_MAP: Record<string, Translations> = {
  'en': en,
  'zh-CN': zhCN,
};

export function useI18n() {
  const language = useSettingsStore((s) => s.settings.language);
  const translations = LOCALE_MAP[language] ?? en;

  const t = useCallback(
    (key: TranslationKey): string => translations[key] ?? key,
    [translations],
  );

  return { t, language };
}
