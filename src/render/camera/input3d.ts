// ============================================================================
// Touch-, Maus- & Rad-Steuerung für die 3D-Iso-Kamera (Baustein 3D-1)
// Unterstützt 1-Finger-Pan mit Nachlauf, 2-Finger-Pinch-Zoom & Mausrad zum Zeiger.
// ============================================================================
import type { Camera3DModel, CameraViewport } from './camera3d';

interface PointerPos {
  x: number;
  y: number;
}

export interface SwipeHandlers3D {
  tryStart(ndcX: number, ndcY: number): boolean;
  move(ndcX: number, ndcY: number): void;
  end(): void;
}

export class CameraInput3D {
  private readonly pointers = new Map<number, PointerPos>();
  private dragging = false;
  private swiping = false;
  private moved = false;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private lastPinchDist = 0;
  private lastMoveAt = 0;
  private readonly tapThresholdPx = 9;
  private readonly onTap: ((ndcX: number, ndcY: number) => void) | undefined;
  private readonly swipe: SwipeHandlers3D | undefined;
  private readonly cleanup: () => void;

  constructor(
    private readonly el: HTMLElement,
    private readonly model: Camera3DModel,
    onTap?: (ndcX: number, ndcY: number) => void,
    swipe?: SwipeHandlers3D
  ) {
    this.onTap = onTap;
    this.swipe = swipe;

    const viewport = (): CameraViewport => ({
      width: this.el.clientWidth || window.innerWidth,
      height: this.el.clientHeight || window.innerHeight
    });

    const toNdc = (clientX: number, clientY: number): { ndcX: number; ndcY: number } => {
      const rect = this.el.getBoundingClientRect();
      const w = rect.width || 1;
      const h = rect.height || 1;
      return {
        ndcX: ((clientX - rect.left) / w) * 2 - 1,
        ndcY: -(((clientY - rect.top) / h) * 2 - 1)
      };
    };

    const onPointerDown = (e: PointerEvent): void => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.el.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        if (this.swipe) {
          const { ndcX, ndcY } = toNdc(e.clientX, e.clientY);
          if (this.swipe.tryStart(ndcX, ndcY)) {
            this.swiping = true;
            this.dragging = false;
            return;
          }
        }
        this.swiping = false;
        this.dragging = true;
        this.moved = false;
        this.startX = e.clientX;
        this.startY = e.clientY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.lastMoveAt = performance.now();
        this.model.vx = 0;
        this.model.vz = 0;
      } else if (this.pointers.size === 2) {
        this.swiping = false;
        this.moved = true;
        this.lastPinchDist = this.pinchDistance();
      }
    };

    const onPointerMove = (e: PointerEvent): void => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.swiping && this.pointers.size === 1) {
        const { ndcX, ndcY } = toNdc(e.clientX, e.clientY);
        this.swipe?.move(ndcX, ndcY);
        return;
      }

      if (this.pointers.size === 2) {
        const dist = this.pinchDistance();
        if (this.lastPinchDist > 4 && dist > 4) {
          const mid = this.pinchMidpoint();
          const { ndcX, ndcY } = toNdc(mid.x, mid.y);
          const vp = viewport();
          this.model.zoomAt(this.lastPinchDist / dist, ndcX, ndcY, vp.width / Math.max(1, vp.height));
        }
        this.lastPinchDist = dist;
        return;
      }

      if (this.pointers.size === 1 && this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        if (!this.moved && Math.hypot(e.clientX - this.startX, e.clientY - this.startY) > this.tapThresholdPx) {
          this.moved = true;
        }
        const vp = viewport();
        const now = performance.now();
        const dt = Math.max(0.008, (now - this.lastMoveAt) / 1000);
        const worldDelta = this.model.screenDeltaToWorldDelta(dx, dy, vp);
        this.model.panByPixels(dx, dy, vp);
        if (this.moved) {
          this.model.vx = (worldDelta.dx / dt) * 0.55;
          this.model.vz = (worldDelta.dz / dt) * 0.55;
        }
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.lastMoveAt = now;
      }
    };

    const onPointerUp = (e: PointerEvent): void => {
      if (this.swiping) {
        this.pointers.delete(e.pointerId);
        if (this.pointers.size === 0) {
          this.swiping = false;
          this.swipe?.end();
        }
        return;
      }
      const wasTap = this.pointers.size === 1 && !this.moved && e.type === 'pointerup';
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) {
        this.dragging = false;
        this.lastPinchDist = 0;
        if (wasTap && this.onTap) {
          const { ndcX, ndcY } = toNdc(e.clientX, e.clientY);
          this.onTap(ndcX, ndcY);
        }
      } else if (this.pointers.size === 1) {
        const rem = [...this.pointers.values()][0];
        if (rem) {
          this.lastX = rem.x;
          this.lastY = rem.y;
          this.lastMoveAt = performance.now();
        }
      }
    };

    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const { ndcX, ndcY } = toNdc(e.clientX, e.clientY);
      const vp = viewport();
      const factor = Math.exp(e.deltaY * 0.0012);
      this.model.zoomAt(factor, ndcX, ndcY, vp.width / Math.max(1, vp.height));
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    this.cleanup = () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('wheel', onWheel);
    };
  }

  get isDragging(): boolean {
    return this.dragging;
  }

  private pinchDistance(): number {
    const pts = [...this.pointers.values()];
    if (pts.length < 2 || !pts[0] || !pts[1]) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  private pinchMidpoint(): PointerPos {
    const pts = [...this.pointers.values()];
    if (pts.length < 2 || !pts[0] || !pts[1]) return { x: 0, y: 0 };
    return { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
  }

  destroy(): void {
    this.cleanup();
  }
}
