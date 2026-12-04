// ============================================================================
// Eingabe → Kamera & Objekt-Steuerung (Baustein 4 & 12):
// Zeigerereignisse (Finger, Maus, Stift), Mausrad, Long-Press und Zeiger-Übernahme
// für das Verschieben von Objekten, ohne Kamera-Gesten zu stören.
// ============================================================================
import { TOUCH_SLOP, type Camera } from './camera';

const HOLD_DELAY_MS = 130;
const LONG_PRESS_MS = 420;

export interface InputHooks {
  /** Hilfsraster umschalten (Taste G, Drei-Finger-Tipp) */
  toggleGrid(): void;
  /** Kurzer Tipp ohne Kamera-Verschieben (CSS-Pixel relativ zum Spielfeld) */
  onTap?: (x: number, y: number) => void;
  /** Beginn einer Wisch-/Ziehbewegung der Kamera */
  onPanStart?: () => void;
  /** Optionaler Fang vor Kamera-Start (z. B. Objekt-Vorschau direkt ziehen); true = Zeiger übernommen */
  onPointerDown?: (x: number, y: number, e: PointerEvent) => boolean;
  onCapturedMove?: (x: number, y: number) => void;
  onCapturedUp?: (x: number, y: number, cancelled: boolean) => void;
  /** Langes Drücken ohne Bewegung (CSS-Pixel relativ zum Spielfeld) */
  onLongPress?: (x: number, y: number) => void;
  /** Fortschritt (0..1) für den sichtbaren Halte-Ring während eines möglichen Long-Press */
  onHoldProgress?: (x: number, y: number, progress: number) => void;
  /** Escape-Taste zum Abbrechen aktiver Modi */
  onEscape?: () => void;
}

export function attachCameraInput(el: HTMLElement, camera: Camera, hooks: InputHooks): () => void {
  const sec = (e: Event): number => e.timeStamp / 1000;
  const pos = (e: PointerEvent | WheelEvent): { x: number; y: number } => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  let down = 0;
  let capturedId: number | null = null;
  let tap: { id: number; x: number; y: number; moved: boolean; multi: boolean } | null = null;
  let holdRaf = 0;
  let holdId: number | null = null;

  const cancelHold = (): void => {
    if (holdRaf) {
      cancelAnimationFrame(holdRaf);
      holdRaf = 0;
    }
    if (holdId !== null) {
      holdId = null;
      hooks.onHoldProgress?.(0, 0, 0);
    }
  };

  const startHold = (pointerId: number, x: number, y: number): void => {
    cancelHold();
    if (!hooks.onLongPress && !hooks.onHoldProgress) return;
    holdId = pointerId;
    const t0 = performance.now();
    const step = (): void => {
      if (holdId !== pointerId) return;
      const elapsed = performance.now() - t0;
      if (elapsed >= LONG_PRESS_MS) {
        holdRaf = 0;
        holdId = null;
        hooks.onHoldProgress?.(0, 0, 0);
        if (tap && tap.id === pointerId && !tap.moved && !tap.multi) {
          camera.pointerUp(pointerId, performance.now() / 1000);
          tap = null;
          hooks.onLongPress?.(x, y);
        }
        return;
      }
      if (elapsed > HOLD_DELAY_MS) {
        const p = Math.max(0, Math.min(1, (elapsed - HOLD_DELAY_MS) / (LONG_PRESS_MS - HOLD_DELAY_MS)));
        hooks.onHoldProgress?.(x, y, p);
      }
      holdRaf = requestAnimationFrame(step);
    };
    holdRaf = requestAnimationFrame(step);
  };

  const onDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetische Events */ }
    const p = pos(e);

    if (down === 0 && hooks.onPointerDown?.(p.x, p.y, e)) {
      capturedId = e.pointerId;
      down = 1;
      cancelHold();
      tap = null;
      return;
    }

    if (capturedId !== null) {
      down++;
      return;
    }

    if (down === 0) {
      tap = { id: e.pointerId, x: p.x, y: p.y, moved: false, multi: false };
      startHold(e.pointerId, p.x, p.y);
    } else if (tap) {
      tap.multi = true;
      cancelHold();
    }

    camera.pointerDown(e.pointerId, p.x, p.y, sec(e));
    down++;
    if (down === 3) {
      cancelHold();
      hooks.toggleGrid();
    }
  };

  const onMove = (e: PointerEvent): void => {
    const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    const events = list.length > 0 ? list : [e];
    if (e.pointerId === capturedId) {
      const last = events[events.length - 1] ?? e;
      const p = pos(last);
      hooks.onCapturedMove?.(p.x, p.y);
      return;
    }
    for (const c of events) {
      const p = pos(c);
      if (tap && tap.id === e.pointerId && !tap.moved && Math.hypot(p.x - tap.x, p.y - tap.y) >= TOUCH_SLOP) {
        tap.moved = true;
        cancelHold();
        hooks.onPanStart?.();
      }
      camera.pointerMove(e.pointerId, p.x, p.y, sec(c));
    }
  };

  const onUp = (e: PointerEvent): void => {
    try { if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    if (e.pointerId === capturedId) {
      capturedId = null;
      down = Math.max(0, down - 1);
      const p = pos(e);
      hooks.onCapturedUp?.(p.x, p.y, e.type === 'pointercancel');
      return;
    }
    if (e.pointerId === holdId) cancelHold();
    camera.pointerUp(e.pointerId, sec(e));
    down = Math.max(0, down - 1);
    if (down === 0 && tap) {
      if (e.type === 'pointerup' && !tap.moved && !tap.multi && tap.id === e.pointerId) {
        const p = pos(e);
        hooks.onTap?.(p.x, p.y);
      }
      tap = null;
    }
  };

  const onWheel = (e: WheelEvent): void => {
    e.preventDefault();                      // Seite nicht scrollen/zoomen
    const p = pos(e);
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    camera.wheel(p.x, p.y, dy, e.ctrlKey);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'g' || e.key === 'G') hooks.toggleGrid();
    else if (e.key === 'Escape') hooks.onEscape?.();
  };
  const noGesture = (e: Event): void => e.preventDefault();   // Safari-Touchpad-Zoom der Seite verhindern

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('gesturestart', noGesture);
  window.addEventListener('keydown', onKey);
  return () => {
    cancelHold();
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('gesturestart', noGesture);
    window.removeEventListener('keydown', onKey);
  };
}
