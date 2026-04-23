import { useCallback, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { isPermissionGranted, requestPermission } from '@tauri-apps/plugin-notification';

/**
 * Send a native desktop notification via Tauri.
 */
export function useDesktopNotification() {
  const lastSentRef = useRef<number>(0);
  const cooldownMs = 15_000;

  const send = useCallback(
    async (title: string, body: string) => {
      const now = Date.now();

      // Check and request permission if needed
      const granted = await isPermissionGranted();
      console.log('[DesktopNotif] Permission granted:', granted);
      if (!granted) {
        const perm = await requestPermission();
        console.log('[DesktopNotif] Permission result:', perm);
        if (perm !== 'granted') {
          console.warn('[DesktopNotif] Permission denied');
          return;
        }
      }

      console.log('[DesktopNotif] Attempting to send:', { title, body });
      if (now - lastSentRef.current < cooldownMs) {
        console.warn('[DesktopNotif] Blocked by cooldown');
        return;
      }
      lastSentRef.current = now;

      try {
        await invoke('show_desktop_notification', { title, body });
        console.log('[DesktopNotif] invoke succeeded');
      } catch (err) {
        console.error('[DesktopNotif] Invoke failed:', err);
      }
    },
    [],
  );

  return { send };
}