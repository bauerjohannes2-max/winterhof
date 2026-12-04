// ============================================================================
// Handy-Vollbild auf Android beim ersten Tippen (Baustein 14, Entscheidung 24):
// iOS Safari kennt kein Vollbild im Browser (dort gilt Startbildschirm-App via manifest.json).
// ============================================================================

export interface FullscreenEnv {
  fullscreenEnabled: boolean;
  coarsePointer: boolean;
  isAndroid: boolean;
  standalone: boolean;
  inFullscreen: boolean;
}

/** Reine Entscheidungsfunktion (ohne DOM), damit die Plattformregeln direkt getestet werden können. */
export function shouldAutoFullscreen(env: FullscreenEnv): boolean {
  return env.fullscreenEnabled && env.coarsePointer && env.isAndroid && !env.standalone && !env.inFullscreen;
}

/** Aktiviert unter Android im Browser beim ersten Tippen still Vollbild + Querformat-Sperre. */
export function attachMobileFullscreen(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => undefined;
  const env: FullscreenEnv = {
    fullscreenEnabled: Boolean(document.fullscreenEnabled),
    coarsePointer: Boolean(window.matchMedia?.('(pointer: coarse)').matches),
    isAndroid: /Android/i.test(navigator.userAgent ?? ''),
    standalone: Boolean(
      window.matchMedia?.('(display-mode: standalone)').matches
      || window.matchMedia?.('(display-mode: fullscreen)').matches
    ),
    inFullscreen: Boolean(document.fullscreenElement)
  };
  if (!shouldAutoFullscreen(env)) return () => undefined;

  const onFirstTap = (): void => {
    const docEl = document.documentElement as HTMLElement & {
      requestFullscreen?: (opts?: { navigationUI?: 'auto' | 'hide' | 'show' }) => Promise<void>;
    };
    docEl.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
    const orientation = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
    orientation?.lock?.('landscape').catch(() => undefined);
  };

  window.addEventListener('pointerdown', onFirstTap, { capture: true, passive: true, once: true });
  return () => window.removeEventListener('pointerdown', onFirstTap, { capture: true });
}
