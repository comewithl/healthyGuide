import { useEffect, useCallback, useRef } from 'react';

type EventCallback = (payload: unknown) => void;

interface TauriEventAPI {
  listen: (event: string, handler: (event: { payload: unknown }) => void) => Promise<() => void>;
  emit: (event: string, payload?: unknown) => Promise<void>;
}

/** Hook for Tauri event communication */
export function useTauriEvents() {
  const unlistenersRef = useRef<Array<() => void>>([]);

  const listen = useCallback(async (event: string, callback: EventCallback) => {
    try {
      const tauriEvent: TauriEventAPI = await import('@tauri-apps/api/event') as unknown as TauriEventAPI;
      const unlisten = await tauriEvent.listen(event, (e) => {
        callback(e.payload);
      });
      unlistenersRef.current.push(unlisten);
      return unlisten;
    } catch {
      // Not running in Tauri context (dev browser)
      return () => {};
    }
  }, []);

  const emit = useCallback(async (event: string, payload?: unknown) => {
    try {
      const tauriEvent: TauriEventAPI = await import('@tauri-apps/api/event') as unknown as TauriEventAPI;
      await tauriEvent.emit(event, payload);
    } catch {
      // Not running in Tauri context
    }
  }, []);

  // Cleanup all listeners on unmount
  useEffect(() => {
    return () => {
      unlistenersRef.current.forEach((unlisten) => unlisten());
      unlistenersRef.current = [];
    };
  }, []);

  return { listen, emit };
}
