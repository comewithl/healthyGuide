import { useEffect } from 'react';
import { useSettingsStore } from '@/stores/settings-store';

/**
 * Applies the current theme to the document root element.
 * Must be called once in the top-level App component.
 */
export function useTheme(): void {
  const theme = useSettingsStore((state) => state.settings.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
}
