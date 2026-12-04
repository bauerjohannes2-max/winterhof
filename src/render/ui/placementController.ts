// ============================================================================
// Platzier- und Verschiebe-Steuerung (Baustein 12)
// Kapselt die Zustandsmaschine für Move- und Place-Modus sauber zwischen
// Eingabe, PlacementPreview, PlaceControls und GameSession.
// ============================================================================
import { footprintOf, type Command, type GameSession, type MapObject } from '../../core';
import type { Camera } from '../camera/camera';
import type { AnimalView } from '../scene/animals';
import type { FieldEffects } from '../scene/fieldEffects';
import type { FieldView } from '../scene/fields';
import { ObjectView } from '../scene/objects';
import {
  findNearestValidTile, gridForWorldCenter, isMovableObject, PlacementPreview, type FootprintValidation
} from '../scene/placement';
import { worldToGrid } from '../scene/iso';
import { PlaceControls } from './placeControls';

export type PlaceTarget =
  | { readonly action: 'buyField'; readonly type: 'field' }
  | { readonly action: 'buyDeco'; readonly type: string }
  | { readonly action: 'placeStoredDeco'; readonly type: string }
  | { readonly action: 'buyPen'; readonly type: string }
  | { readonly action: 'buyStation'; readonly type: string };

type ModeState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'move'; readonly object: MapObject; gx: number; gy: number; lastVal: FootprintValidation }
  | { readonly kind: 'place'; readonly target: PlaceTarget; gx: number; gy: number; lastVal: FootprintValidation };

export interface PlacementControllerDeps {
  root: HTMLElement;
  session: GameSession;
  camera: Camera;
  preview: PlacementPreview;
  controls: PlaceControls;
  objectView: ObjectView;
  fieldView: FieldView;
  animalView: AnimalView;
  effects: FieldEffects;
  onModeChange?: (active: boolean) => void;
}

export class PlacementController {
  private mode: ModeState = { kind: 'idle' };
  private dragOffsetGx = 0;
  private dragOffsetGy = 0;

  constructor(private readonly deps: PlacementControllerDeps) {
    this.syncAttributes();
  }

  get isActive(): boolean {
    return this.mode.kind !== 'idle';
  }

  startMove(obj: MapObject): boolean {
    if (!isMovableObject(obj)) {
      this.deps.objectView.triggerShake(obj.id);
      this.deps.effects.spawnObjectWarning(obj.id, obj, 'Steht fest am Hofplatz');
      return false;
    }
    this.clearHidden();
    const val = this.deps.preview.show(obj.type, obj.gx, obj.gy, this.deps.session.state, obj.id);
    this.mode = { kind: 'move', object: obj, gx: obj.gx, gy: obj.gy, lastVal: val };
    this.hideOriginal(obj);
    this.deps.controls.show(obj.kind, obj.type, obj.gx, obj.gy, val, obj.kind === 'deco');
    this.deps.onModeChange?.(true);
    this.syncAttributes();
    return true;
  }

  startPlace(target: PlaceTarget): boolean {
    const state = this.deps.session.state;
    const fp = footprintOf({ type: target.type });
    const center = worldToGrid(this.deps.camera.view.cx, this.deps.camera.view.cy);
    const start = findNearestValidTile(state, center.gx - fp.w / 2, center.gy - fp.h / 2, fp.w, fp.h)
      ?? { gx: Math.round(center.gx - fp.w / 2), gy: Math.round(center.gy - fp.h / 2) };

    this.clearHidden();
    const val = this.deps.preview.show(target.type, start.gx, start.gy, state, null);
    this.mode = { kind: 'place', target, gx: start.gx, gy: start.gy, lastVal: val };
    this.deps.controls.show('place', target.type, start.gx, start.gy, val, false);
    this.deps.onModeChange?.(true);
    this.syncAttributes();
    return true;
  }

  /** Prüft bei pointerdown, ob die Vorschau direkt gezogen wird (ohne Kamera-Bewegung). */
  beginDragAtScreen(sx: number, sy: number): boolean {
    if (this.mode.kind === 'idle') return false;
    const w = this.deps.camera.screenToWorld(sx, sy);
    if (!this.deps.preview.hitTest(w.x, w.y)) return false;

    const g = worldToGrid(w.x, w.y);
    const type = this.mode.kind === 'move' ? this.mode.object.type : this.mode.target.type;
    const fp = footprintOf({ type });
    this.dragOffsetGx = g.gx - (this.mode.gx + fp.w / 2);
    this.dragOffsetGy = g.gy - (this.mode.gy + fp.h / 2);
    this.deps.controls.setDragging(true);
    return true;
  }

  moveDragToScreen(sx: number, sy: number): void {
    if (this.mode.kind === 'idle') return;
    const w = this.deps.camera.screenToWorld(sx, sy);
    const type = this.mode.kind === 'move' ? this.mode.object.type : this.mode.target.type;
    const fp = footprintOf({ type });
    const g = worldToGrid(w.x, w.y);
    const gx = Math.round(g.gx - this.dragOffsetGx - fp.w / 2);
    const gy = Math.round(g.gy - this.dragOffsetGy - fp.h / 2);
    this.setTile(gx, gy);
  }

  endDrag(): void {
    this.deps.controls.setDragging(false);
  }

  /** Tippen neben das Objekt im Move/Place-Modus springt direkt zu dieser Kachel (Clash-Komfort). */
  jumpToWorld(wx: number, wy: number): void {
    if (this.mode.kind === 'idle') return;
    const type = this.mode.kind === 'move' ? this.mode.object.type : this.mode.target.type;
    const fp = footprintOf({ type });
    const next = gridForWorldCenter(wx, wy, fp.w, fp.h);
    this.setTile(next.gx, next.gy);
  }

  confirm(): void {
    if (this.mode.kind === 'idle') return;
    const { gx, gy, lastVal } = this.mode;
    const type = this.mode.kind === 'move' ? this.mode.object.type : this.mode.target.type;
    if (!lastVal.ok) {
      this.deps.effects.spawnObjectWarning('platzier', { type, gx, gy }, 'Hier ist kein Bauplatz');
      return;
    }

    let cmd: Command;
    if (this.mode.kind === 'move') {
      const obj = this.mode.object;
      if (obj.gx === gx && obj.gy === gy) {
        this.cancel();
        return;
      }
      cmd = { type: 'moveObject', objectId: obj.id, gx, gy };
    } else {
      const t = this.mode.target;
      switch (t.action) {
        case 'buyField': cmd = { type: 'buyField', gx, gy }; break;
        case 'buyDeco': cmd = { type: 'buyDeco', decoType: t.type, gx, gy }; break;
        case 'placeStoredDeco': cmd = { type: 'placeStoredDeco', decoType: t.type, gx, gy }; break;
        case 'buyPen': cmd = { type: 'buyPen', penType: t.type, gx, gy }; break;
        case 'buyStation': cmd = { type: 'buyStation', stationType: t.type, gx, gy }; break;
      }
    }

    const res = this.deps.session.dispatch(cmd);
    if (!res.ok) {
      this.deps.effects.spawnObjectWarning('platzier', { type, gx, gy }, res.error.message);
      return;
    }

    const placedId = this.mode.kind === 'move'
      ? this.mode.object.id
      : res.events.find((e) => e.type === 'objectPlaced')?.objectId;
    this.cancel();
    if (placedId) {
      if (type === 'field') this.deps.fieldView.triggerPop(placedId);
      else this.deps.objectView.triggerPop(placedId);
    }
    this.deps.effects.spawnPlaceDust({ type, gx, gy });
  }

  storeCurrentDeco(): void {
    if (this.mode.kind !== 'move' || this.mode.object.kind !== 'deco') return;
    const obj = this.mode.object;
    const res = this.deps.session.dispatch({ type: 'storeDeco', decoId: obj.id });
    if (!res.ok) {
      this.deps.effects.spawnObjectWarning(obj.id, obj, res.error.message);
      return;
    }
    this.cancel();
    this.deps.effects.spawnBurst(obj, 0xffd76a, 'Eingelagert');
  }

  cancel(): void {
    if (this.mode.kind === 'idle') return;
    this.clearHidden();
    this.deps.preview.hide();
    this.deps.controls.hide();
    this.mode = { kind: 'idle' };
    this.deps.onModeChange?.(false);
    this.syncAttributes();
  }

  refresh(): void {
    if (this.mode.kind === 'idle') return;
    this.setTile(this.mode.gx, this.mode.gy, true);
  }

  private setTile(gx: number, gy: number, force = false): void {
    if (this.mode.kind === 'idle') return;
    if (!force && this.mode.gx === gx && this.mode.gy === gy) return;
    this.mode.gx = gx;
    this.mode.gy = gy;
    const type = this.mode.kind === 'move' ? this.mode.object.type : this.mode.target.type;
    const ignoreId = this.mode.kind === 'move' ? this.mode.object.id : null;
    const val = this.deps.preview.show(type, gx, gy, this.deps.session.state, ignoreId);
    this.mode.lastVal = val;
    const kind = this.mode.kind === 'move' ? this.mode.object.kind : 'place';
    const canStore = this.mode.kind === 'move' && this.mode.object.kind === 'deco';
    this.deps.controls.show(kind, type, gx, gy, val, canStore);
    this.syncAttributes();
  }

  private hideOriginal(obj: MapObject): void {
    if (obj.kind === 'field') this.deps.fieldView.setHiddenId(obj.id);
    else if (obj.kind === 'pen') {
      this.deps.objectView.setHiddenId(obj.id);
      this.deps.animalView.setHiddenPenId(obj.id);
    } else {
      this.deps.objectView.setHiddenId(obj.id);
    }
  }

  private clearHidden(): void {
    this.deps.objectView.setHiddenId(null);
    this.deps.fieldView.setHiddenId(null);
    this.deps.animalView.setHiddenPenId(null);
  }

  private syncAttributes(): void {
    if (this.mode.kind === 'idle') {
      this.deps.root.dataset['modus'] = 'spiel';
      delete this.deps.root.dataset['platzGueltig'];
      return;
    }
    this.deps.root.dataset['modus'] = this.mode.kind === 'move' ? 'verschieben' : 'platzieren';
    this.deps.root.dataset['platzGueltig'] = this.mode.lastVal.ok ? '1' : '0';
  }
}
