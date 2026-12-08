// ============================================================================
// Zentrale 3D-Szene: Synchronisiert Spielwelt, Effekte & Platzier-Raster (Baustein 3D-2/3)
// ============================================================================
import * as THREE from 'three';
import { fieldGrowth, footprintOf, type GameState, type MapObject } from '../../core';
import type { ChickenPenHandle } from '../models/chickenPen3d';
import type { Field3DHandle } from '../models/field3d';
import { ObstacleInstancer3D } from '../models/obstacles3d';
import { createModelForObject, type ObjectModelHandle } from '../models/registry';
import { createSharedMaterials, type SharedMaterials } from '../models/types';
import { gridCenterToWorld } from '../world/coords';
import { createLighting, type WorldLighting } from '../world/lighting';
import { createTerrain3D, type Terrain3DHandle } from '../world/terrain3d';
import { createWorldTextures, type WorldTextures } from '../world/textures';
import { Effects3D } from './effects3d';

interface SceneEntry {
  obj: MapObject;
  readonly handle: ObjectModelHandle;
}

export class WorldScene3D {
  readonly scene = new THREE.Scene();
  readonly textures: WorldTextures;
  readonly materials: SharedMaterials;
  readonly lighting: WorldLighting;
  readonly terrain: Terrain3DHandle;
  readonly objectsGroup = new THREE.Group();
  readonly effects: Effects3D;
  private readonly obstacles: ObstacleInstancer3D;
  private readonly entries = new Map<string, SceneEntry>();
  private readonly selectionOutline: THREE.LineSegments;
  private readonly placePad: THREE.Mesh;
  private readonly placeGrid: THREE.LineSegments;
  private clock = 0;
  private forcedBakeryWorking: boolean | null = null;

  constructor() {
    this.textures = createWorldTextures();
    this.materials = createSharedMaterials(this.textures);
    this.lighting = createLighting(this.scene);
    this.terrain = createTerrain3D(this.textures);
    this.scene.add(this.terrain.group);

    this.objectsGroup.name = 'welt-objekte';
    this.scene.add(this.objectsGroup);

    this.obstacles = new ObstacleInstancer3D(this.materials);
    this.scene.add(this.obstacles.group);

    this.effects = new Effects3D();
    this.scene.add(this.effects.mesh);

    // Dezenter weiß-goldener Auswahlrahmen um angetipptes Objekt
    const selGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.02, 1));
    const selMat = new THREE.LineBasicMaterial({ color: 0xffdf6b, transparent: true, opacity: 0.9 });
    this.selectionOutline = new THREE.LineSegments(selGeo, selMat);
    this.selectionOutline.visible = false;
    this.scene.add(this.selectionOutline);

    // Platzier-Raute + lokales 7×7-Bodenraster (nur im Verschieben-/Bauen-Modus sichtbar)
    const padGeo = new THREE.PlaneGeometry(1, 1);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x52c838,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.placePad = new THREE.Mesh(padGeo, padMat);
    this.placePad.position.y = 0.026;
    this.placePad.visible = false;
    this.scene.add(this.placePad);

    const gridPts: number[] = [];
    const span = 4;
    for (let i = -span; i <= span; i++) {
      gridPts.push(-span, 0, i, span, 0, i);
      gridPts.push(i, 0, -span, i, 0, span);
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    const gMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
    this.placeGrid = new THREE.LineSegments(gGeo, gMat);
    this.placeGrid.position.y = 0.022;
    this.placeGrid.visible = false;
    this.scene.add(this.placeGrid);
  }

  /** Test-Helfer: Backstube-Arbeitsanimation gezielt vorführen/prüfen. */
  setForcedBakeryWorking(working: boolean | null): void {
    this.forcedBakeryWorking = working;
    for (const e of this.entries.values()) {
      if (e.obj.type === 'bakery' && e.handle.setWorking) {
        const active = working !== null ? working : e.obj.kind === 'station' && e.obj.queue.length > 0;
        e.handle.setWorking(active);
      }
    }
  }

  setSelection(obj: Pick<MapObject, 'type' | 'gx' | 'gy'> | null): void {
    if (!obj) {
      this.selectionOutline.visible = false;
      return;
    }
    const fp = footprintOf(obj);
    const c = gridCenterToWorld(obj.gx, obj.gy, fp.w, fp.h);
    this.selectionOutline.position.set(c.x, 0.03, c.z);
    this.selectionOutline.scale.set(fp.w * 0.98, 1, fp.h * 0.98);
    this.selectionOutline.visible = true;
  }

  setPlacementPreview(gx: number, gy: number, w: number, h: number, valid: boolean, active: boolean): void {
    this.placePad.visible = active;
    this.placeGrid.visible = active;
    if (!active) return;
    const c = gridCenterToWorld(gx, gy, w, h);
    this.placePad.position.set(c.x, 0.028, c.z);
    this.placePad.scale.set(w * 0.96, 1, h * 0.96);
    (this.placePad.material as THREE.MeshBasicMaterial).color.setHex(valid ? 0x4fd442 : 0xe53e38);
    this.placeGrid.position.set(Math.round(c.x), 0.022, Math.round(c.z));
  }

  getObjectWorldCenter(id: string): { x: number; y: number; z: number } | null {
    const e = this.entries.get(id);
    if (!e) return null;
    const fp = footprintOf(e.obj);
    const c = gridCenterToWorld(e.obj.gx, e.obj.gy, fp.w, fp.h);
    return { x: c.x, y: 0.45, z: c.z };
  }

  triggerFieldHarvest(id: string): void {
    const e = this.entries.get(id);
    if (!e || e.obj.kind !== 'field') return;
    (e.handle as Field3DHandle).playHarvestAnim();
    const c = this.getObjectWorldCenter(id);
    if (c) this.effects.spawnBurst(c.x, 0.25, c.z, [0xf5c842, 0xd8a828, 0x9eb83c], 11);
  }

  triggerFieldPlant(id: string): void {
    const e = this.entries.get(id);
    if (!e || e.obj.kind !== 'field') return;
    (e.handle as Field3DHandle).playPlantAnim();
    const c = this.getObjectWorldCenter(id);
    if (c) this.effects.spawnBurst(c.x, 0.15, c.z, [0x7a502f, 0x7fd35a, 0xa2dc62], 8);
  }

  triggerPenCollect(id: string): void {
    const e = this.entries.get(id);
    if (!e || e.obj.type !== 'chicken_pen') return;
    (e.handle as ChickenPenHandle).triggerCollectHop();
    const c = this.getObjectWorldCenter(id);
    if (c) this.effects.spawnBurst(c.x, 0.4, c.z, [0xffffff, 0xffe49c, 0xf2b73b], 12);
  }

  triggerPenFeed(id: string): void {
    const e = this.entries.get(id);
    if (!e || e.obj.type !== 'chicken_pen') return;
    (e.handle as ChickenPenHandle).triggerFeedBurst();
    const c = this.getObjectWorldCenter(id);
    if (c) this.effects.spawnBurst(c.x, 0.3, c.z, [0xf5c842, 0xffe27a], 10);
  }

  triggerBakeryPop(id: string): void {
    const e = this.entries.get(id);
    if (e?.handle.triggerPop) e.handle.triggerPop();
    const c = this.getObjectWorldCenter(id);
    if (c) this.effects.spawnBurst(c.x, 0.85, c.z, [0xffd86b, 0xffa638, 0xffffff], 10);
  }

  triggerRewardBurst(id: string): void {
    const c = this.getObjectWorldCenter(id);
    if (c) this.effects.spawnBurst(c.x, 0.65, c.z, [0xf7c948, 0xfff3b0, 0x7fd35a], 12);
  }

  sync(state: GameState, nowMs: number): void {
    const seen = new Set<string>();
    const obstacleObjs: MapObject[] = [];

    for (const obj of state.objects) {
      if (obj.kind === 'obstacle') {
        obstacleObjs.push(obj);
        continue;
      }
      seen.add(obj.id);
      let entry = this.entries.get(obj.id);
      if (!entry || entry.obj.type !== obj.type) {
        if (entry) {
          this.objectsGroup.remove(entry.handle.group);
          entry.handle.dispose?.();
        }
        const handle = createModelForObject(obj, this.materials, this.textures);
        handle.group.userData['objectId'] = obj.id;
        handle.group.userData['objectType'] = obj.type;
        handle.group.userData['objectKind'] = obj.kind;
        this.objectsGroup.add(handle.group);
        entry = { obj, handle };
        this.entries.set(obj.id, entry);
      } else {
        entry.obj = obj;
      }

      const fp = footprintOf(obj);
      const center = gridCenterToWorld(obj.gx, obj.gy, fp.w, fp.h);
      entry.handle.group.position.set(center.x, 0, center.z);

      if (obj.kind === 'field') {
        const fh = entry.handle as Field3DHandle;
        fh.setGridPos(obj.gx, obj.gy);
        const g = fieldGrowth(obj, nowMs);
        fh.setCrop(g ? g.crop : null, g ? g.stage : -1);
      } else if (obj.kind === 'pen' && obj.type === 'chicken_pen') {
        const ph = entry.handle as ChickenPenHandle;
        ph.syncAnimals(obj.animals);
      } else if (obj.kind === 'station' && entry.handle.setWorking) {
        const working =
          obj.type === 'bakery' && this.forcedBakeryWorking !== null
            ? this.forcedBakeryWorking
            : obj.queue.length > 0;
        entry.handle.setWorking(working);
      }
    }

    for (const [id, entry] of this.entries) {
      if (seen.has(id)) continue;
      this.objectsGroup.remove(entry.handle.group);
      entry.handle.dispose?.();
      this.entries.delete(id);
    }
    this.obstacles.sync(obstacleObjs);
  }

  update(dt: number): void {
    const step = Math.min(Math.max(dt, 0), 0.05);
    this.clock += step;
    this.terrain.update(step, this.clock);
    this.effects.update(step);
    for (const e of this.entries.values()) {
      e.handle.update?.(step, this.clock);
    }
  }

  dispose(): void {
    for (const e of this.entries.values()) {
      e.handle.dispose?.();
    }
    this.entries.clear();
    this.obstacles.dispose();
    this.effects.dispose();
    this.selectionOutline.geometry.dispose();
    (this.selectionOutline.material as THREE.Material).dispose();
    this.placePad.geometry.dispose();
    (this.placePad.material as THREE.Material).dispose();
    this.placeGrid.geometry.dispose();
    (this.placeGrid.material as THREE.Material).dispose();
    this.materials.dispose();
    this.textures.dispose();
  }
}
