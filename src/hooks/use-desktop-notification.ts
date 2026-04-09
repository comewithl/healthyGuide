import { useCallback, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';

/**
 * Send a native desktop notification via Tauri.
 */
export function useDesktopNotification() {
  const lastSentRef = useRef<number>(0);
  const cooldownMs = 15_000; // minimum 15s between notifications

  const send = useCallback(
    async (title: string, body: string) => {
      const now = Date.now();
      console.log('[DesktopNotif] Attempting to send:', { title, body, lastSent: lastSentRef.current, cooldown: cooldownMs, elapsed: now - lastSentRef.current });

      if (now - lastSentRef.current < cooldownMs) {
        console.warn('[DesktopNotif] Blocked by cooldown:', now - lastSentRef.current, 'ms');
        return;
      }
      lastSentRef.current = now;

      try {
        console.log('[DesktopNotif] Calling Tauri invoke...');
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