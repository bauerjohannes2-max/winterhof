// ============================================================================
// Winterhof 3D – Einstiegspunkt (Baustein 3D-1 bis 3D-4, Entsch. 112)
// Echtzeit-3D mit Three.js, Raycast-Picking, Hay-Day-Wischernte & modernem UI.
// ============================================================================
import * as THREE from 'three';
import {
  CONTENT,
  GameSession,
  canPlace,
  fieldGrowth,
  footprintOf,
  type GameState,
  type MapObject
} from '../core';
import { SoundEngine } from './audio/sound';
import { attachMobileFullscreen } from './boot/fullscreen';
import { registerServiceWorker } from './boot/sw';
import { Camera3DModel } from './camera/camera3d';
import { CameraInput3D } from './camera/input3d';
import { pickObjectAtNdc, projectWorldToScreen, raycastGroundAtNdc } from './scene/picking3d';
import { WorldScene3D } from './scene/worldScene';
import { ContextBar3D, type ContextMode } from './ui/contextBar3d';
import { flyIconToTarget } from './ui/flyEffects';
import { Hud3D } from './ui/hud3d';
import { iconCoin, iconItem, iconStar } from './ui/icons3d';
import { openLoadingScreen } from './ui/loading';
import { watchOrientation } from './ui/orientation';

declare global {
  interface Window {
    __winterhof3d?: {
      setCamera: (x: number, z: number, viewTiles: number) => void;
      setBakeryWorking: (working: boolean | null) => void;
      addDemoChickens: (count: number) => void;
      selectObject: (id: string | null) => void;
      openBuild: () => void;
      stats: () => { calls: number; triangles: number; fps: number; readyMs: number };
    };
  }
}

interface PlaceDraft {
  readonly kind: 'move' | 'build_field' | 'build_deco';
  readonly objectId?: string;
  readonly decoType?: string;
  readonly w: number;
  readonly h: number;
  readonly label: string;
  gx: number;
  gy: number;
}

async function boot(): Promise<void> {
  const startMs = performance.now();
  const loading = openLoadingScreen();
  loading.progress(0.2);

  const root = document.getElementById('neu-root');
  if (!root) throw new Error('#neu-root fehlt');

  const session = new GameSession({ store: window.localStorage });
  const sound = new SoundEngine();
  sound.setSettings(session.state.settings.sfx, session.state.settings.music);
  loading.progress(0.45);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(root.clientWidth || window.innerWidth, root.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  root.appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 160);
  const camModel = new Camera3DModel(5.2, 5.6, 13.5);
  const world = new WorldScene3D();
  loading.progress(0.75);

  let demoChickenCount = 0;
  let selectedId: string | null = null;
  let buildOpen = false;
  let placeDraft: PlaceDraft | null = null;
  let swipeMode: { action: 'harvest' | 'plant'; crop: string; combo: number } | null = null;

  const viewportSize = (): { w: number; h: number } => ({
    w: root.clientWidth || window.innerWidth,
    h: root.clientHeight || window.innerHeight
  });

  const screenPosForObject = (id: string): { x: number; y: number } => {
    const c = world.getObjectWorldCenter(id);
    const { w, h } = viewportSize();
    if (!c) return { x: w * 0.5, y: h * 0.5 };
    return projectWorldToScreen(c.x, c.y, c.z, camera, w, h);
  };

  const renderUi = (): void => {
    const now = Date.now();
    const state = session.state;
    hud.update(state, buildOpen);

    let mode: ContextMode = { kind: 'none' };
    if (placeDraft) {
      const check = canPlace(
        state,
        placeDraft.gx,
        placeDraft.gy,
        placeDraft.w,
        placeDraft.h,
        placeDraft.objectId ?? null
      );
      world.setSelection(null);
      world.setPlacementPreview(placeDraft.gx, placeDraft.gy, placeDraft.w, placeDraft.h, check.ok, true);
      mode = {
        kind: 'place',
        label: placeDraft.label,
        valid: check.ok,
        reason: check.ok ? '' : check.reason,
        isNew: placeDraft.kind !== 'move'
      };
    } else {
      world.setPlacementPreview(0, 0, 1, 1, true, false);
      if (buildOpen) {
        world.setSelection(null);
        mode = { kind: 'build' };
      } else if (selectedId) {
        const obj = state.objects.find((o) => o.id === selectedId) ?? null;
        if (obj) {
          world.setSelection(obj);
          mode = { kind: 'object', objectId: obj.id };
        } else {
          selectedId = null;
          world.setSelection(null);
        }
      } else {
        world.setSelection(null);
      }
    }

    contextBar.setMode(mode, state, now);
  };

  const flyGain = (
    svgHtml: string,
    objId: string,
    target: 'silo' | 'barn' | 'coins' | 'level',
    label?: string,
    delayMs = 0
  ): void => {
    const pos = screenPosForObject(objId);
    flyIconToTarget(svgHtml, pos.x, pos.y, hud.getTargetEl(target), () => hud.pulse(target), label, delayMs);
  };

  const doHarvestField = (fieldId: string, combo = 0): boolean => {
    const res = session.dispatch({ type: 'harvest', fieldId });
    if (!res.ok) return false;
    sound.playHarvest(combo);
    world.triggerFieldHarvest(fieldId);
    const ev = res.events.find((e) => e.type === 'harvested');
    if (ev && ev.type === 'harvested') {
      flyGain(iconItem(ev.crop, 22), fieldId, 'silo', `+${ev.qty}`);
    }
    return true;
  };

  const doPlantField = (fieldId: string, crop: string): boolean => {
    const res = session.dispatch({ type: 'plant', fieldId, crop });
    if (!res.ok) return false;
    sound.playPlant();
    world.triggerFieldPlant(fieldId);
    return true;
  };

  const hud = new Hud3D({
    onToggleBuild() {
      sound.playTap();
      placeDraft = null;
      selectedId = null;
      buildOpen = !buildOpen;
      renderUi();
    },
    onToggleSound() {
      const next = !session.state.settings.sfx;
      session.dispatch({ type: 'setSetting', key: 'sfx', value: next });
      sound.setSettings(next, session.state.settings.music);
      if (next) sound.playTap();
      renderUi();
    }
  });

  const contextBar = new ContextBar3D({
    onHarvest(fieldId) {
      if (!doHarvestField(fieldId, 0)) sound.playError();
    },
    onPlant(fieldId, crop) {
      if (!doPlantField(fieldId, crop)) sound.playError();
    },
    onCollectPen(penId) {
      const res = session.dispatch({ type: 'collectPen', penId });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playCollect();
      world.triggerPenCollect(penId);
      const ev = res.events.find((e) => e.type === 'animalsCollected');
      if (ev && ev.type === 'animalsCollected') {
        flyGain(iconItem(ev.item, 22), penId, 'barn', `+${ev.qty}`);
      }
    },
    onFeedPen(penId) {
      const res = session.dispatch({ type: 'feedPen', penId });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playPlant();
      world.triggerPenFeed(penId);
    },
    onBuyAnimal(penId) {
      const res = session.dispatch({ type: 'buyAnimal', penId });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playPlace();
      world.triggerPenCollect(penId);
    },
    onCraft(stationId, item) {
      const res = session.dispatch({ type: 'startProduction', stationId, item });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playCraft();
      world.triggerBakeryPop(stationId);
    },
    onCollectStation(stationId) {
      const res = session.dispatch({ type: 'collectProduct', stationId });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playCollect();
      world.triggerRewardBurst(stationId);
      const ev = res.events.find((e) => e.type === 'productCollected');
      if (ev && ev.type === 'productCollected') {
        flyGain(iconItem(ev.item, 22), stationId, 'barn', '+1');
      }
    },
    onFulfillOrder(orderId) {
      const res = session.dispatch({ type: 'fulfillOrder', orderId });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playOrderDelivered();
      world.triggerRewardBurst('wishlistBoard');
      const coinEv = res.events.find((e) => e.type === 'coinsChanged');
      if (coinEv && coinEv.type === 'coinsChanged') {
        flyGain(iconCoin(22), 'wishlistBoard', 'coins', `+${coinEv.delta}`);
      }
      const xpEv = res.events.find((e) => e.type === 'xpGained');
      if (xpEv && xpEv.type === 'xpGained') {
        flyGain(iconStar(20), 'wishlistBoard', 'level', `+${xpEv.amount} XP`, 110);
      }
    },
    onClaimDaily() {
      const res = session.dispatch({ type: 'claimDaily' });
      if (!res.ok) {
        sound.playError();
        return;
      }
      sound.playCollect();
      world.triggerRewardBurst('dailyChest');
      const coinEv = res.events.find((e) => e.type === 'coinsChanged');
      if (coinEv && coinEv.type === 'coinsChanged') {
        flyGain(iconCoin(22), 'dailyChest', 'coins', `+${coinEv.delta}`);
      }
    },
    onStartMove(objectId) {
      const obj = session.state.objects.find((o) => o.id === objectId);
      if (!obj || CONTENT.map.fixed.includes(obj.type)) return;
      sound.playTap();
      const fp = footprintOf(obj);
      buildOpen = false;
      placeDraft = {
        kind: 'move',
        objectId: obj.id,
        w: fp.w,
        h: fp.h,
        label: 'Verschieben',
        gx: obj.gx,
        gy: obj.gy
      };
      renderUi();
    },
    onStartBuild(kind) {
      sound.playTap();
      buildOpen = false;
      const gx = Math.round(camModel.targetX);
      const gy = Math.round(camModel.targetZ);
      if (kind === 'field') {
        placeDraft = { kind: 'build_field', w: 1, h: 1, label: 'Neues Weizenfeld', gx, gy };
      } else {
        const name = CONTENT.decorations[kind]?.name ?? kind;
        placeDraft = { kind: 'build_deco', decoType: kind, w: 1, h: 1, label: name, gx, gy };
      }
      renderUi();
    },
    onConfirmPlace() {
      if (!placeDraft) return;
      const d = placeDraft;
      let ok = false;
      if (d.kind === 'move' && d.objectId) {
        const res = session.dispatch({ type: 'moveObject', objectId: d.objectId, gx: d.gx, gy: d.gy });
        ok = res.ok;
        if (ok) selectedId = d.objectId;
      } else if (d.kind === 'build_field') {
        const res = session.dispatch({ type: 'buyField', gx: d.gx, gy: d.gy });
        ok = res.ok;
      } else if (d.kind === 'build_deco' && d.decoType) {
        const res = session.dispatch({ type: 'buyDeco', decoType: d.decoType, gx: d.gx, gy: d.gy });
        ok = res.ok;
      }
      if (!ok) {
        sound.playError();
        return;
      }
      sound.playPlace();
      placeDraft = null;
      renderUi();
    },
    onCancelPlace() {
      sound.playTap();
      placeDraft = null;
      renderUi();
    },
    onClose() {
      sound.playTap();
      selectedId = null;
      buildOpen = false;
      placeDraft = null;
      renderUi();
    }
  });

  const moveDraftToNdc = (ndcX: number, ndcY: number): void => {
    if (!placeDraft) return;
    const hit = raycastGroundAtNdc(ndcX, ndcY, camera);
    if (!hit) return;
    const ngx = Math.floor(hit.x - (placeDraft.w - 1) * 0.5);
    const ngy = Math.floor(hit.z - (placeDraft.h - 1) * 0.5);
    if (ngx !== placeDraft.gx || ngy !== placeDraft.gy) {
      placeDraft.gx = ngx;
      placeDraft.gy = ngy;
      renderUi();
    }
  };

  const camInput = new CameraInput3D(
    renderer.domElement,
    camModel,
    (ndcX, ndcY) => {
      hud.closePopover();
      if (placeDraft) {
        moveDraftToNdc(ndcX, ndcY);
        return;
      }
      const hitId = pickObjectAtNdc(ndcX, ndcY, camera, world.objectsGroup);
      buildOpen = false;
      selectedId = hitId;
      if (hitId) sound.playTap();
      renderUi();
    },
    {
      tryStart(ndcX, ndcY) {
        if (placeDraft) {
          const hit = raycastGroundAtNdc(ndcX, ndcY, camera);
          if (hit) {
            const gx = Math.floor(hit.x);
            const gy = Math.floor(hit.z);
            if (
              gx >= placeDraft.gx &&
              gx < placeDraft.gx + placeDraft.w &&
              gy >= placeDraft.gy &&
              gy < placeDraft.gy + placeDraft.h
            ) {
              return true;
            }
          }
          return false;
        }
        if (!selectedId) return false;
        const selObj = session.state.objects.find((o) => o.id === selectedId);
        if (!selObj || selObj.kind !== 'field') return false;
        const hitId = pickObjectAtNdc(ndcX, ndcY, camera, world.objectsGroup);
        if (!hitId) return false;
        const hitField = session.state.objects.find((o) => o.id === hitId && o.kind === 'field');
        if (!hitField || hitField.kind !== 'field') return false;
        const g = fieldGrowth(hitField, Date.now());
        if (g?.ready) {
          swipeMode = { action: 'harvest', crop: g.crop, combo: 0 };
          if (doHarvestField(hitField.id, 0)) swipeMode.combo++;
          return true;
        }
        if (!hitField.crop) {
          swipeMode = { action: 'plant', crop: 'wheat', combo: 0 };
          doPlantField(hitField.id, 'wheat');
          return true;
        }
        return false;
      },
      move(ndcX, ndcY) {
        if (placeDraft) {
          moveDraftToNdc(ndcX, ndcY);
          return;
        }
        if (!swipeMode) return;
        const hitId = pickObjectAtNdc(ndcX, ndcY, camera, world.objectsGroup);
        if (!hitId) return;
        if (swipeMode.action === 'harvest') {
          if (doHarvestField(hitId, swipeMode.combo)) swipeMode.combo++;
        } else {
          doPlantField(hitId, swipeMode.crop);
        }
      },
      end() {
        swipeMode = null;
      }
    }
  );

  const syncWorld = (state: Readonly<GameState>): void => {
    const now = Date.now();
    if (demoChickenCount <= 1) {
      world.sync(state, now);
    } else {
      const objects: MapObject[] = state.objects.map((o) => {
        if (o.kind === 'pen' && o.type === 'chicken_pen' && o.animals.length < demoChickenCount) {
          const extra = Array.from({ length: demoChickenCount - o.animals.length }, (_, i) => ({
            id: `demo_${i + 2}`,
            nick: `Huhn ${i + 2}`,
            state: 'producing' as const,
            readyAt: now + 60_000,
            lastPet: 0
          }));
          return { ...o, animals: [...o.animals, ...extra] };
        }
        return o;
      });
      world.sync({ ...state, objects }, now);
    }
    renderUi();
  };

  syncWorld(session.state);
  session.subscribe((_events, next) => syncWorld(next));

  const resize = (): void => {
    const { w, h } = viewportSize();
    renderer.setSize(w, h);
    camModel.applyToCamera(camera, w / Math.max(1, h));
  };
  resize();
  window.addEventListener('resize', resize);

  const { w: initW, h: initH } = viewportSize();
  camModel.applyToCamera(camera, initW / Math.max(1, initH));
  world.lighting.updateShadowTarget(camModel.targetX, camModel.targetZ);
  renderer.render(world.scene, camera);
  loading.progress(1);

  let paused = false;
  watchOrientation((portrait) => {
    paused = portrait;
    sound.setPaused(portrait);
  });

  attachMobileFullscreen();
  const unlockAudio = (): void => sound.unlock();
  window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });

  let fps = 60;
  let frames = 0;
  let fpsTimer = performance.now();
  let lastFrame = performance.now();
  let rafId = 0;

  const loop = (now: number): void => {
    rafId = window.requestAnimationFrame(loop);
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (paused) return;

    camModel.step(dt, camInput.isDragging);
    const { w, h } = viewportSize();
    camModel.applyToCamera(camera, w / Math.max(1, h));
    world.lighting.updateShadowTarget(camModel.targetX, camModel.targetZ);
    world.update(dt);
    renderer.render(world.scene, camera);

    frames++;
    if (now - fpsTimer >= 500) {
      fps = Math.round((frames * 1000) / Math.max(1, now - fpsTimer));
      frames = 0;
      fpsTimer = now;
    }
  };
  rafId = window.requestAnimationFrame(loop);

  const tickTimer = window.setInterval(() => {
    if (paused) return;
    session.tick();
    syncWorld(session.state);
  }, 1000);

  const readyMs = Math.round(performance.now() - startMs);
  window.__winterhof3d = {
    setCamera(x, z, viewTiles) {
      camModel.setView(x, z, viewTiles);
      const { w, h } = viewportSize();
      camModel.applyToCamera(camera, w / Math.max(1, h));
      world.lighting.updateShadowTarget(camModel.targetX, camModel.targetZ);
      renderer.render(world.scene, camera);
    },
    setBakeryWorking(working) {
      world.setForcedBakeryWorking(working);
      renderer.render(world.scene, camera);
    },
    addDemoChickens(count) {
      demoChickenCount = count;
      syncWorld(session.state);
      world.update(0.016);
      renderer.render(world.scene, camera);
    },
    selectObject(id) {
      buildOpen = false;
      placeDraft = null;
      selectedId = id;
      renderUi();
    },
    openBuild() {
      selectedId = null;
      placeDraft = null;
      buildOpen = true;
      renderUi();
    },
    stats() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        fps,
        readyMs
      };
    }
  };

  window.addEventListener('pagehide', () => {
    window.cancelAnimationFrame(rafId);
    window.clearInterval(tickTimer);
    session.flush();
    camInput.destroy();
    hud.destroy();
    contextBar.destroy();
    sound.destroy();
  });

  await loading.close();
  void registerServiceWorker(2);
}

boot().catch((err) => {
  console.error('[Winterhof 3D] Startfehler:', err);
});
