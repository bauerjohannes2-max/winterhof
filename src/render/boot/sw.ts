// ============================================================================
// Offline-Service-Worker (Baustein 14, Entscheidung 21):
// Registriert ./sw.js erst nach dem Spielstart und wärmt genau die aktive Qualitätsstufe (@1x/@2x) nach.
// ============================================================================
import type { Quality } from './quality';

function sendWarmMessage(worker: ServiceWorker, quality: Quality): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(resolve, 8000);
    channel.port1.onmessage = () => {
      window.clearTimeout(timer);
      resolve();
    };
    try {
      worker.postMessage({ type: 'WARM_QUALITY', quality }, [channel.port2]);
    } catch {
      window.clearTimeout(timer);
      resolve();
    }
  });
}

/** Registriert den Service Worker im Produktions-Build und wärmt die aktive Atlas-Auflösung im Hintergrund nach. */
export async function registerServiceWorker(quality: Quality, onReady?: () => void): Promise<boolean> {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }
  try {
    await navigator.serviceWorker.register('./sw.js', { scope: './' });
    const reg = await navigator.serviceWorker.ready;
    const worker = reg.active ?? navigator.serviceWorker.controller;
    if (worker) await sendWarmMessage(worker, quality);
    onReady?.();
    return true;
  } catch {
    return false;
  }
}
