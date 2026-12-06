// ============================================================================
// Winterhof – neue Darstellung (Neustart, docs/NEUSTART_PLAN.md), Einstieg
// Baustein 3: Technik-Gerüst · Baustein 4: Kamera · Baustein 5/6: Boden & Wege ·
// Baustein 7/7b: Kontaktschatten & Boden-Deko · Baustein 9: Felder · Baustein 10: Alle Objekte & Tiefe ·
// Baustein 11: Tiere im Gehege · Baustein 12: Antippen, Platzieren, Verschieben.
// Liest den Kern nur über ../core, ändert den Spielstand nur über Befehle.
// ============================================================================
import { Application, Assets, type Container, type Texture, type WebGLRenderer } from 'pixi.js';
import {
  buildPathField, CONTENT, footprintOf, GameSession, isFieldReady, isPlotOwned, meadow, pathTiles, plotIdAt,
  plotStatus, terrainMap, type FieldObject, type MapObject
} from '../core';
import { Camera, maxZoomForWidth } from './camera/camera';
import { attachCameraInput } from './camera/input';
import { cameraConfig, startView } from './camera/mapView';
import { SoundEngine } from './audio/sound';
import { AnimalView } from './scene/animals';
import { AtmosphereView } from './scene/atmosphere';
import { boxesForObjects, computeDepthOrder } from './scene/depth';
import { FieldEffects } from './scene/fieldEffects';
import { FieldView } from './scene/fields';
import { GridOverlay } from './scene/grid';
import { Ground } from './scene/ground';
import { GroundDecoView } from './scene/groundDeco';
import { createAtlasAlphaSampler, pickObjectAtWorld } from './scene/hitTest';
import { gridToWorld, worldToGrid } from './scene/iso';
import { ObjectView } from './scene/objects';
import { PlacementPreview } from './scene/placement';
import { PlotOverlay } from './scene/plotOverlay';
import { StationBadgeView } from './scene/stationBadges';

import { loadStartAssets } from './boot/assets';
import { attachMobileFullscreen } from './boot/fullscreen';
import { ATLAS_MAX, chooseQuality, renderResolution, SLOW_FPS, type Quality } from './boot/quality';
import { registerServiceWorker } from './boot/sw';
import { createWorld, layerOrder } from './scene/layers';
import { BuildDrawer } from './ui/buildDrawer';
import { FieldTool } from './ui/fieldTool';
import { HudView } from './ui/hud';
import { HudMenus } from './ui/hudMenus';
import { openLoadingScreen } from './ui/loading';
import { ObjectBar } from './ui/objectBar';
import { watchOrientation } from './ui/orientation';
import { PlaceControls } from './ui/placeControls';
import { PlacementController } from './ui/placementController';
import { PlotBar } from './ui/plotBar';
import { StandModal } from './ui/standModal';
import { StartGuideView, type GuideTarget } from './ui/startGuide';
import { StationPanel } from './ui/stationPanel';

const SLOW_KEY = 'winterhof_grafik_leicht';
/** Hintergrund der leeren Welt (Schnee, STIL_REGELN) */
const SNOW = '#dfe9f3';

function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}
function writeFlag(key: string): void {
  try { localStorage.setItem(key, '1'); } catch { /* privates Fenster: nächster Start misst neu */ }
}

/** Speicheranbindung für GameSession (localStorage mit stillem Speicher-Fallback). */
function browserStore(): { getItem(k: string): string | null; setItem(k: string, v: string): void } {
  const fallback = new Map<string, string>();
  return {
    getItem(k: string): string | null {
      try { return localStorage.getItem(k); } catch { return fallback.get(k) ?? null; }
    },
    setItem(k: string, v: string): void {
      try { localStorage.setItem(k, v); } catch { fallback.set(k, v); }
    }
  };
}

/** Größte Textur der Grafikkarte direkt aus Pixis WebGL-Kontext (kein zweiter Wegwerf-Kontext beim Start). */
function maxTextureSize(app: Application): number {
  const gl = (app.renderer as Partial<WebGLRenderer>).gl;
  return gl ? Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) : 0;
}

/** Misst die ersten Sekunden; ist das Gerät für @2x zu langsam, startet es beim nächsten Mal leicht. */
function watchFirstSeconds(app: Application, q: Quality): void {
  if (q === 1) return;
  const samples: number[] = [];
  const sample = (): void => {
    if (!app.ticker.started) return;            // hochkant pausiert: nicht mitzählen
    samples.push(app.ticker.FPS);
    if (samples.length < 10) return;
    app.ticker.remove(sample);
    samples.sort((a, b) => a - b);
    const median = samples[Math.floor(samples.length / 2)] ?? SLOW_FPS;
    if (median < SLOW_FPS) writeFlag(SLOW_KEY);
  };
  window.setTimeout(() => app.ticker.add(sample), 2000);  // Startlast abwarten
}

/** Kamera = Verschiebung + Zoom des einen Welt-Containers; steht sie still, auf ganze Bildpunkte gerundet (scharf). */
function applyCamera(worldRoot: Container, camera: Camera, resolution: number, vw: number, vh: number): void {
  const { cx, cy, zoom } = camera.view;
  let x = vw / 2 - cx * zoom, y = vh / 2 - cy * zoom;
  if (camera.idle) { x = Math.round(x * resolution) / resolution; y = Math.round(y * resolution) / resolution; }
  worldRoot.scale.set(zoom);
  worldRoot.position.set(x, y);
}

async function start(): Promise<void> {
  const t0 = performance.now();
  const root = document.getElementById('neu-root');
  if (!root) throw new Error('#neu-root fehlt');
  const loading = openLoadingScreen();
  // Balken nach echten Etappen (grob nach Datenmenge): Motiv da 10 % (index.html), Spiel-Skript geladen 35 %,
  // Grafik gestartet 45 %, Bilder 45–100 %. Nie geschätzt oder nach Zeit vorgerückt.
  loading.progress(0.35);

  const dpr = window.devicePixelRatio || 1;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const deviceBase = {
    dpr, cores: nav.hardwareConcurrency, memoryGb: nav.deviceMemory, slowBefore: readFlag(SLOW_KEY),
    maxZoom: maxZoomForWidth(Math.max(root.clientWidth, root.clientHeight))
  };
  const prelimQ = chooseQuality({ ...deviceBase, maxTextureSize: ATLAS_MAX * 2 });
  // Bild-Atlanten schon während der WebGL-Initialisierung parallel laden & dekodieren
  let assetsReady = loadStartAssets(prelimQ, (p) => loading.progress(0.45 + p * 0.55));

  const app = new Application();
  await app.init({
    resizeTo: root,
    background: SNOW,
    antialias: false,
    autoDensity: true,
    resolution: renderResolution(prelimQ, dpr),
    preference: 'webgl',
    powerPreference: 'high-performance'
  });
  const q = chooseQuality({ ...deviceBase, maxTextureSize: maxTextureSize(app) });
  if (q !== prelimQ) {
    app.renderer.resize(app.screen.width, app.screen.height, renderResolution(q, dpr));
    await assetsReady;
    assetsReady = loadStartAssets(q, (p) => loading.progress(0.45 + p * 0.55));
  }
  root.appendChild(app.canvas);
  loading.progress(0.45);

  // Kartendaten + Spielstand vorbereiten, während die Bilder im Hintergrund fertig werden
  const session = new GameSession({ store: browserStore() });
  const map = terrainMap();
  const pathBox = { gx0: map.minGx, gy0: map.minGy, w: map.maxGx - map.minGx + 1, h: map.maxGy - map.minGy + 1 };
  const pathsFor = (objects: readonly MapObject[]) => buildPathField(pathTiles(objects), CONTENT.paths.surfaces, pathBox);
  const startObjects = session.state.objects;
  const startPaths = pathsFor(startObjects);
  const startMeadow = meadow();
  await assetsReady;

  const world = createWorld();
  app.stage.addChild(world.root);

  const maxSharp = (q === 2 ? 1.65 : 1) * (q / app.renderer.resolution);
  const camera = new Camera({ ...cameraConfig(map), maxSharpZoom: maxSharp });
  camera.resize(app.screen.width, app.screen.height);
  const sv = startView(map, app.screen.width, app.screen.height);
  camera.setView(sv.cx, sv.cy, sv.zoom);

  const params = new URLSearchParams(location.search);
  const ground = new Ground(startMeadow, Assets.get<Texture>('wiese'), Assets.get<Texture>('erde'), Assets.get<Texture>('steine'), startPaths);
  world.layer.grund.addChild(ground.view);

  const groundDeco = new GroundDecoView(startMeadow, startObjects, startPaths);
  world.layer.bodenzeichnung.addChild(groundDeco.view);

  const objectSig = (objects: readonly MapObject[]): string => objects.map((o) => (
    o.kind === 'station' ? `${o.id}:${o.type}:${o.gx},${o.gy}:${o.wrapped ? 1 : 0}` : `${o.id}:${o.type}:${o.gx},${o.gy}`
  )).join('|');
  const pathSig = (objects: readonly MapObject[]): string => objects
    .filter((o) => o.kind === 'deco' && CONTENT.decorations[o.type]?.group === 'path')
    .map((o) => `${o.id}:${o.type}:${o.gx},${o.gy}`).join('|');

  let lastObjectSig = objectSig(startObjects);
  let lastPathSig = pathSig(startObjects);
  let currentPaths = startPaths;
  let currentDepths = computeDepthOrder(boxesForObjects(startObjects));

  // Objekte + Felder + Tiere teilen sich `objekte` für exakte topologische Vorn/Hinten-Tiefensortierung; Erdwülste liegen in `bodenzeichnung`.
  const objectView = new ObjectView(startObjects, { objects: world.layer.objekte, shadows: world.layer.kontaktschatten }, currentDepths);
  const fieldView = new FieldView(world.layer.bodenzeichnung, world.layer.objekte, startObjects, Date.now(), currentDepths);
  const animalView = new AnimalView(world.layer.objekte, world.layer.effekte, startObjects, currentDepths);
  const fieldEffects = new FieldEffects();
  world.layer.effekte.addChild(fieldEffects.view);
  const stationBadges = new StationBadgeView(startObjects);
  world.layer.effekte.addChild(stationBadges.view);
  const atmosphere = new AtmosphereView(startObjects);
  world.layer.effekte.addChild(atmosphere.view);

  const sound = new SoundEngine();
  sound.setSettings(session.state.settings.sfx, session.state.settings.music);
  const unlockAudio = (): void => sound.unlock();
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });

  let currentViewRect = { x0: -900, y0: -500, x1: 900, y1: 500 };
  const coverView = (): void => {
    const a = camera.screenToWorld(0, 0), e = camera.screenToWorld(app.screen.width, app.screen.height);
    const viewRect = { x0: a.x, y0: a.y, x1: e.x, y1: e.y };
    currentViewRect = viewRect;
    ground.cover(viewRect);
    objectView.cull(viewRect);
    fieldView.cull(viewRect);
    animalView.cull(viewRect);
  };
  // Globales Hilfsraster ab Baustein 12 standardmäßig AUS (Entsch. 22); G / 3-Finger bleibt zum Prüfen erhalten.
  const grid = new GridOverlay(map, params.get('raster') === '1');
  world.layer.auswahl.addChild(grid.view);

  const placementPreview = new PlacementPreview();
  world.layer.auswahl.addChild(placementPreview.view);
  const plotOverlay = new PlotOverlay();
  world.layer.auswahl.addChild(plotOverlay.view);

  let buildDrawerRef: BuildDrawer | null = null;
  let hudRef: HudView | null = null;
  let hudMenusRef: HudMenus | null = null;
  let placementCtrlRef: PlacementController | null = null;
  let stationPanelRef: StationPanel | null = null;
  let standModalRef: StandModal | null = null;
  let plotBarRef: PlotBar | null = null;
  let startGuideRef: StartGuideView | null = null;

  const closeGameplayOverlays = (): void => {
    stationPanelRef?.close();
    standModalRef?.close();
    plotBarRef?.close(true);
    plotOverlay.clear();
  };

  const placeControls = new PlaceControls(camera, {
    onConfirm: () => placementCtrlRef?.confirm(),
    onCancel: () => placementCtrlRef?.cancel(),
    onStore: () => placementCtrlRef?.storeCurrentDeco()
  });

  const placementCtrl = new PlacementController({
    root,
    session,
    camera,
    preview: placementPreview,
    controls: placeControls,
    objectView,
    fieldView,
    animalView,
    effects: fieldEffects,
    onModeChange: (active) => {
      buildDrawerRef?.setSuppressed(active);
      hudRef?.setSuppressed(active);
      if (active) {
        hudMenusRef?.close();
        closeGameplayOverlays();
      }
    }
  });
  placementCtrlRef = placementCtrl;

  let harvestCombo = 0;
  let lastHarvestAt = 0;

  const fieldTool = new FieldTool(app.canvas, camera, {
    getState: () => session.state,
    getNow: () => Date.now(),
    onHarvest(field: FieldObject): boolean {
      const res = session.dispatch({ type: 'harvest', fieldId: field.id });
      if (!res.ok) {
        sound.playError();
        fieldView.triggerShake(field.id);
        fieldEffects.spawnWarning(field, res.error.message);
        return false;
      }
      const nowMs = Date.now();
      harvestCombo = nowMs - lastHarvestAt < 900 ? Math.min(7, harvestCombo + 1) : 0;
      lastHarvestAt = nowMs;
      sound.playHarvest(harvestCombo);
      fieldView.triggerPop(field.id);
      const hv = res.events.find((ev) => ev.type === 'harvested');
      const xpEv = res.events.find((ev) => ev.type === 'xpGained');
      if (hv && hv.type === 'harvested') {
        fieldEffects.spawnHarvest(field, hv.crop, hv.qty, xpEv && xpEv.type === 'xpGained' ? xpEv.amount : 0);
      }
      return true;
    },
    onPlant(field: FieldObject, cropId: string): boolean {
      const res = session.dispatch({ type: 'plant', fieldId: field.id, crop: cropId });
      if (!res.ok) {
        sound.playError();
        fieldView.triggerShake(field.id);
        fieldEffects.spawnWarning(field, res.error.message);
        return false;
      }
      sound.playPlant();
      fieldView.triggerPop(field.id);
      fieldEffects.spawnPlant(field);
      return true;
    },
    onMove(field: FieldObject): void {
      placementCtrl.startMove(field);
    }
  });

  const objectBar = new ObjectBar(camera, {
    getState: () => session.state,
    getNow: () => Date.now(),
    onFeedPen(pen): void {
      const res = session.dispatch({ type: 'feedPen', penId: pen.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(pen.id);
        fieldEffects.spawnObjectWarning(pen.id, pen, res.error.message);
        return;
      }
      sound.playCraft();
      objectView.triggerPop(pen.id);
      animalView.triggerPenHop(pen.id);
      const ev = res.events.find((x) => x.type === 'animalsFed');
      const n = ev && ev.type === 'animalsFed' ? ev.animalIds.length : 1;
      fieldEffects.spawnBurst(pen, 0x8be063, `${n}× Gefüttert`);
    },
    onCollectPen(pen): void {
      const res = session.dispatch({ type: 'collectPen', penId: pen.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(pen.id);
        fieldEffects.spawnObjectWarning(pen.id, pen, res.error.message);
        return;
      }
      sound.playCollect();
      objectView.triggerPop(pen.id);
      animalView.triggerPenHop(pen.id);
      const ev = res.events.find((x) => x.type === 'animalsCollected');
      const xp = res.events.find((x) => x.type === 'xpGained');
      if (ev && ev.type === 'animalsCollected') {
        const name = CONTENT.items[ev.item]?.name ?? ev.item;
        const xpTxt = xp && xp.type === 'xpGained' ? `  +${xp.amount} XP` : '';
        fieldEffects.spawnBurst(pen, 0xffd76a, `+${ev.qty} ${name}${xpTxt}`);
      }
    },
    onBuyAnimal(pen): void {
      const res = session.dispatch({ type: 'buyAnimal', penId: pen.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(pen.id);
        fieldEffects.spawnObjectWarning(pen.id, pen, res.error.message);
        return;
      }
      sound.playCollect();
      objectView.triggerPop(pen.id);
      animalView.triggerPenHop(pen.id);
      const pdef = CONTENT.pens[pen.type];
      const adef = pdef ? CONTENT.animals[pdef.animal] : undefined;
      fieldEffects.spawnBurst(pen, 0xffd76a, `+1 ${adef?.name ?? 'Tier'}`);
    },
    onUnwrapStation(station): void {
      const res = session.dispatch({ type: 'unwrapStation', stationId: station.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(station.id);
        fieldEffects.spawnObjectWarning(station.id, station, res.error.message);
        return;
      }
      sound.playCollect();
      objectView.triggerPop(station.id);
      fieldEffects.spawnBurst(station, 0xffd76a, 'Ausgepackt! +20 XP');
    },
    onCollectStation(station): void {
      const res = session.dispatch({ type: 'collectProduct', stationId: station.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(station.id);
        fieldEffects.spawnObjectWarning(station.id, station, res.error.message);
        return;
      }
      sound.playCollect();
      objectView.triggerPop(station.id);
      const ev = res.events.find((x) => x.type === 'productCollected');
      const xp = res.events.find((x) => x.type === 'xpGained');
      if (ev && ev.type === 'productCollected') {
        const name = CONTENT.items[ev.item]?.name ?? ev.item;
        const xpTxt = xp && xp.type === 'xpGained' ? `  +${xp.amount} XP` : '';
        fieldEffects.spawnBurst(station, 0xffd76a, `+1 ${name}${xpTxt}`);
      }
    },
    onClaimDaily(): void {
      const chest = session.state.objects.find((o) => o.type === 'dailyChest');
      const res = session.dispatch({ type: 'claimDaily' });
      if (!res.ok) {
        sound.playError();
        if (chest) {
          objectView.triggerShake(chest.id);
          fieldEffects.spawnObjectWarning(chest.id, chest, res.error.message);
        }
        return;
      }
      sound.playOrderDelivered();
      const ev = res.events.find((x) => x.type === 'dailyClaimed');
      if (chest && ev && ev.type === 'dailyClaimed') {
        objectView.triggerPop(chest.id);
        fieldEffects.spawnBurst(chest, 0xffd76a, `+${ev.coins} Münzen`);
      }
    },
    onClearObstacle(obj, buyMissing): void {
      const res = session.dispatch({ type: 'clearObstacle', obstacleId: obj.id, buyMissing });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(obj.id);
        fieldEffects.spawnObjectWarning(obj.id, obj, res.error.message);
        return;
      }
      sound.playClear();
      objectBar.close();
      const ev = res.events.find((x) => x.type === 'obstacleCleared');
      const xp = res.events.find((x) => x.type === 'xpGained');
      const xpTxt = xp && xp.type === 'xpGained' ? `+${xp.amount} XP` : 'Geräumt!';
      const msg = ev && ev.type === 'obstacleCleared' && ev.deco ? `Tanne gelagert · ${xpTxt}` : xpTxt;
      fieldEffects.spawnBurst(obj, 0xa8e8ff, msg);
    },
    onInspectPlot(pid): void {
      sound.playTap();
      const plot = map.plotById(pid);
      if (!plot) return;
      fieldTool.close();
      buildDrawer.close();
      hudMenusRef?.close();
      plotBarRef?.open(plot);
      plotOverlay.show(plot, plotStatus(session.state, plot));
    },
    onMove(obj): void {
      objectBar.close();
      placementCtrl.startMove(obj);
    },
    onOpenOrders(): void {
      hudMenusRef?.open('auftraege');
    },
    onOpenGondola(): void {
      hudMenusRef?.open('bergbahn');
    },
    onStoreDeco(obj): void {
      const res = session.dispatch({ type: 'storeDeco', decoId: obj.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(obj.id);
        fieldEffects.spawnObjectWarning(obj.id, obj, res.error.message);
        return;
      }
      sound.playPlace();
      objectBar.close();
      fieldEffects.spawnBurst(obj, 0xffd76a, 'Eingelagert');
    }
  });

  const stationPanel = new StationPanel({
    getState: () => session.state,
    getNow: () => Date.now(),
    onBeforeOpen: () => {
      fieldTool.close();
      objectBar.close();
      buildDrawer.close();
      hudMenusRef?.close();
      standModalRef?.close();
      plotBarRef?.close(true);
    },
    onSyncNeeded: () => session.tick(),
    onStartCraft: (station, itemId) => {
      const res = session.dispatch({ type: 'startProduction', stationId: station.id, item: itemId });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(station.id);
        return { ok: false, message: res.error.message };
      }
      sound.playCraft();
      objectView.triggerPop(station.id);
      const name = CONTENT.items[itemId]?.name ?? itemId;
      fieldEffects.spawnBurst(station, 0x8be063, `${name} gestartet`);
      return { ok: true };
    },
    onCollect: (station) => {
      const res = session.dispatch({ type: 'collectProduct', stationId: station.id });
      if (!res.ok) {
        sound.playError();
        objectView.triggerShake(station.id);
        return { ok: false, message: res.error.message };
      }
      sound.playCollect();
      objectView.triggerPop(station.id);
      const ev = res.events.find((x) => x.type === 'productCollected');
      const xp = res.events.find((x) => x.type === 'xpGained');
      if (ev && ev.type === 'productCollected') {
        const name = CONTENT.items[ev.item]?.name ?? ev.item;
        const xpTxt = xp && xp.type === 'xpGained' ? `  +${xp.amount} XP` : '';
        fieldEffects.spawnBurst(station, 0xffd76a, `+1 ${name}${xpTxt}`);
      }
      return { ok: true };
    },
    onMove: (station) => placementCtrl.startMove(station)
  });
  stationPanelRef = stationPanel;

  const standModal = new StandModal({
    getState: () => session.state,
    getNow: () => Date.now(),
    onBeforeOpen: () => {
      fieldTool.close();
      objectBar.close();
      buildDrawer.close();
      hudMenusRef?.close();
      stationPanel.close();
      plotBarRef?.close(true);
    },
    onSyncNeeded: () => session.tick(),
    onList: (slot, item, qty, price) => {
      const res = session.dispatch({ type: 'listOnStand', slot, item, qty, price });
      if (!res.ok) return { ok: false, message: res.error.message };
      const standProp = session.state.objects.find((o) => o.type === 'farmStand');
      if (standProp) objectView.triggerPop(standProp.id);
      return { ok: true };
    },
    onCollect: (slot) => {
      const res = session.dispatch({ type: 'collectStand', slot });
      if (!res.ok) return { ok: false, message: res.error.message };
      const ev = res.events.find((x) => x.type === 'standCollected');
      const standProp = session.state.objects.find((o) => o.type === 'farmStand');
      if (standProp && ev && ev.type === 'standCollected') {
        objectView.triggerPop(standProp.id);
        fieldEffects.spawnBurst(standProp, 0xffd76a, `+${ev.coins} Münzen`);
      }
      return { ok: true };
    }
  });
  standModalRef = standModal;

  const plotBar = new PlotBar({
    getState: () => session.state,
    onBeforeOpen: () => {
      fieldTool.close();
      objectBar.close();
      buildDrawer.close();
      hudMenusRef?.close();
      stationPanel.close();
      standModal.close();
    },
    onClose: () => plotOverlay.clear(),
    onBuy: (plot) => {
      const res = session.dispatch({ type: 'unlockPlot', plotId: plot.id });
      if (!res.ok) {
        sound.playError();
        return { ok: false, message: res.error.message };
      }
      sound.playOrderDelivered();
      const center = gridToWorld((plot.x0 + plot.x1 + 1) / 2, (plot.y0 + plot.y1 + 1) / 2);
      fieldEffects.spawnBurstAt(center.x, center.y, 0x8be063, 'Neues Land! +40 XP');
      return { ok: true };
    }
  });
  plotBarRef = plotBar;

  const buildDrawer = new BuildDrawer({
    getState: () => session.state,
    onBeforeOpen: () => {
      fieldTool.close();
      objectBar.close();
      hudMenusRef?.close();
      closeGameplayOverlays();
    },
    onSelect: (target) => placementCtrl.startPlace(target)
  });
  buildDrawerRef = buildDrawer;

  const hudMenus = new HudMenus({
    getState: () => session.state,
    getNow: () => Date.now(),
    isGridShown: () => grid.shown,
    toggleGrid: () => { grid.setShown(!grid.shown); root.dataset['raster'] = grid.shown ? '1' : '0'; },
    isGuideDismissed: () => startGuideRef?.isDismissed() ?? false,
    toggleGuide: () => {
      if (!startGuideRef) return;
      if (startGuideRef.isDismissed()) startGuideRef.resetDismissed(session.state, Date.now());
      else startGuideRef.dismiss();
    },
    dispatch: (cmd) => session.dispatch(cmd),
    onBeforeOpen: () => {
      fieldTool.close();
      objectBar.close();
      buildDrawer.close();
      closeGameplayOverlays();
    }
  });
  hudMenusRef = hudMenus;

  const hud = new HudView(session.state, Date.now(), {
    onOpenMenu: (kind) => hudMenus.open(kind)
  });
  hudRef = hud;

  const focusGuideTarget = (target: GuideTarget): void => {
    if (target === 'open_ziele') {
      sound.playTap();
      hudMenus.open('ziele');
      return;
    }
    if (target === 'open_auftraege') {
      sound.playTap();
      hudMenus.open('auftraege');
      return;
    }
    const now = Date.now();
    const objs = session.state.objects;
    let obj: MapObject | undefined;
    if (target === 'ripe_field') {
      obj = objs.find((o): o is FieldObject => o.kind === 'field' && isFieldReady(o, now)) ?? objs.find((o) => o.kind === 'field');
    } else if (target === 'empty_field') {
      obj = objs.find((o): o is FieldObject => o.kind === 'field' && !o.crop) ?? objs.find((o) => o.kind === 'field');
    } else if (target === 'pen_chicken') {
      obj = objs.find((o) => o.kind === 'pen' && o.type === 'chicken_pen') ?? objs.find((o) => o.kind === 'pen');
    } else if (target === 'bakery') {
      obj = objs.find((o) => o.kind === 'station' && o.type === 'bakery');
    }
    if (!obj) return;
    const fp = footprintOf(obj);
    const pt = gridToWorld(obj.gx + fp.w / 2, obj.gy + fp.h / 2);
    camera.setView(pt.x, pt.y, Math.max(camera.view.zoom, camera.zoomLimits().min * 1.15));
    sound.playTap();
    if (obj.kind === 'field') fieldView.triggerPop(obj.id);
    else objectView.triggerPop(obj.id);
    fieldEffects.spawnBurst(obj, 0xffd76a, 'Hier tippen!');
  };

  const startGuide = new StartGuideView(session.state, Date.now(), {
    onFocus: focusGuideTarget
  });
  startGuideRef = startGuide;

  const syncGuideSuppressed = (): void => {
    startGuide.setSuppressed(
      placementCtrl.isActive || hudMenus.isOpen || buildDrawer.isOpen || stationPanel.isOpen ||
      standModal.isOpen || plotBar.isOpen || fieldTool.isOpen || objectBar.isOpen
    );
  };

  const atlasHit = createAtlasAlphaSampler();

  session.subscribe((events, state) => {
    sound.setSettings(state.settings.sfx, state.settings.music);
    const sig = objectSig(state.objects);
    if (sig !== lastObjectSig) {
      lastObjectSig = sig;
      currentDepths = computeDepthOrder(boxesForObjects(state.objects));
      objectView.sync(state.objects, currentDepths);
      const pSig = pathSig(state.objects);
      if (pSig !== lastPathSig) {
        lastPathSig = pSig;
        currentPaths = pathsFor(state.objects);
        ground.setPaths(currentPaths);
      }
      groundDeco.update(state.objects, currentPaths);
      coverView();
    }
    atmosphere.sync(state.objects);
    atmosphere.setLighting(state.settings.lighting, new Date());
    root.dataset['licht'] = atmosphere.currentLighting;
    fieldView.sync(state.objects, Date.now(), currentDepths);
    animalView.sync(state.objects, currentDepths);
    stationBadges.sync(state.objects);
    fieldTool.refresh();
    objectBar.refresh();
    stationPanel.refresh();
    standModal.refresh();
    plotBar.refresh();
    buildDrawer.refresh();
    hud.update(state, Date.now());
    hudMenus.refresh();
    startGuide.update(state, Date.now());
    syncGuideSuppressed();
    let gondolaBonusShown = false;
    for (const ev of events) {
      if (ev.type === 'levelUp') {
        hud.showLevelUp(ev.level, ev.coinBonus);
        sound.playLevelUp();
      } else if (ev.type === 'orderFulfilled') {
        sound.playOrderDelivered();
      } else if (ev.type === 'offerClosed' && ev.accepted) {
        sound.playOrderDelivered();
        const board = state.objects.find((o) => o.type === 'wishlistBoard');
        if (board) fieldEffects.spawnBurst(board, 0xffd76a, 'Besuch bedient!');
      } else if (ev.type === 'gondolaCrateFilled') {
        sound.playGondolaCrate();
      } else if (ev.type === 'gondolaBonusClaimed') {
        gondolaBonusShown = true;
        sound.playGondolaDepart();
        const sleighObj = state.objects.find((o) => o.type === 'sleigh');
        if (sleighObj) fieldEffects.spawnBurst(sleighObj, 0xffd76a, `Bergbahn-Bonus! +${ev.xp} XP`);
      } else if (ev.type === 'gondolaDeparted' && !gondolaBonusShown) {
        sound.playGondolaDepart();
      } else if (ev.type === 'fishCaught') {
        sound.playCollect();
        if (ev.treasure) sound.playOrderDelivered();
      } else if (ev.type === 'mineTripStarted') {
        sound.playClear();
      } else if (ev.type === 'mineTripCollected') {
        sound.playOrderDelivered();
      } else if (ev.type === 'festivalTaskDone') {
        sound.playOrderDelivered();
      } else if (ev.type === 'festivalRewardClaimed') {
        sound.playCollect();
      } else if (ev.type === 'objectPlaced' || ev.type === 'objectMoved') {
        sound.playPlace();
      }
    }
    placementCtrl.refresh();
  });

  app.renderer.on('resize', (w: number, h: number) => camera.resize(w, h));
  attachCameraInput(app.canvas, camera, {
    toggleGrid: () => { grid.setShown(!grid.shown); root.dataset['raster'] = grid.shown ? '1' : '0'; },
    onPanStart: () => {
      fieldTool.close();
      objectBar.close();
      buildDrawer.close();
      closeGameplayOverlays();
    },
    onPointerDown: (sx, sy) => placementCtrl.beginDragAtScreen(sx, sy),
    onCapturedMove: (sx, sy) => placementCtrl.moveDragToScreen(sx, sy),
    onCapturedUp: () => placementCtrl.endDrag(),
    onHoldProgress: (sx, sy, progress) => {
      if (placementCtrl.isActive) {
        placeControls.setHoldRing(0, 0, 0);
        return;
      }
      placeControls.setHoldRing(sx, sy, progress);
    },
    onLongPress: (sx, sy) => {
      if (placementCtrl.isActive) return;
      const w = camera.screenToWorld(sx, sy);
      const hit = pickObjectAtWorld(w.x, w.y, session.state.objects, currentDepths, atlasHit.sample, atlasHit.aspect);
      if (!hit) return;
      fieldTool.close();
      objectBar.close();
      buildDrawer.close();
      placementCtrl.startMove(hit);
    },
    onTap: (sx, sy) => {
      const w = camera.screenToWorld(sx, sy);
      if (placementCtrl.isActive) {
        placementCtrl.jumpToWorld(w.x, w.y);
        return;
      }
      buildDrawer.close();
      const hit = pickObjectAtWorld(w.x, w.y, session.state.objects, currentDepths, atlasHit.sample, atlasHit.aspect);
      if (!hit) {
        fieldTool.close();
        objectBar.close();
        const g = worldToGrid(w.x, w.y);
        const pid = plotIdAt(Math.floor(g.gx), Math.floor(g.gy));
        if (pid && !isPlotOwned(pid, session.state)) {
          const plot = map.plotById(pid);
          if (plot) {
            plotBar.open(plot);
            plotOverlay.show(plot, plotStatus(session.state, plot));
            return;
          }
        }
        closeGameplayOverlays();
        return;
      }
      if (hit.kind === 'field') {
        objectBar.close();
        closeGameplayOverlays();
        fieldTool.open(hit);
        return;
      }
      if (hit.kind === 'station' && !hit.wrapped) {
        sound.playTap();
        fieldTool.close();
        objectBar.close();
        objectView.triggerPop(hit.id);
        stationPanel.open(hit);
        return;
      }
      if (hit.kind === 'prop' && hit.type === 'farmStand') {
        sound.playTap();
        fieldTool.close();
        objectBar.close();
        objectView.triggerPop(hit.id);
        standModal.open();
        return;
      }
      sound.playTap();
      fieldTool.close();
      closeGameplayOverlays();
      objectView.triggerPop(hit.id);
      objectBar.open(hit);
    },
    onEscape: () => {
      if (standModal.isOpen) standModal.close();
      else if (hudMenus.isOpen) hudMenus.close();
      else if (placementCtrl.isActive) placementCtrl.cancel();
      else {
        fieldTool.close();
        objectBar.close();
        buildDrawer.close();
        closeGameplayOverlays();
      }
    }
  });
  root.dataset['raster'] = grid.shown ? '1' : '0';
  atmosphere.setLighting(session.state.settings.lighting, new Date());
  root.dataset['licht'] = atmosphere.currentLighting;

  const trace: { t: number; cx: number; cy: number; z: number }[] | null = import.meta.env.DEV ? [] : null;
  if (trace) (window as unknown as { __kameraSpur: typeof trace }).__kameraSpur = trace;
  if (import.meta.env.DEV) {
    (window as unknown as { __wege: (l: [number, number, string][]) => void }).__wege = (list) => {
      const extra: MapObject[] = list.map(([gx, gy, type], i) => ({ id: `weg_${i}`, kind: 'deco', type, gx, gy }));
      const nextPaths = pathsFor(extra);
      ground.setPaths(nextPaths);
      groundDeco.update([...session.state.objects, ...extra], nextPaths);
    };
  }

  let paused = false;
  const syncSoundPause = (): void => {
    sound.setPaused(paused || document.visibilityState === 'hidden');
  };
  window.setInterval(() => {
    if (!paused) {
      session.tick();
      startGuide.update(session.state, Date.now());
    }
  }, 1000);
  window.addEventListener('pagehide', () => session.flush());
  document.addEventListener('visibilitychange', () => {
    syncSoundPause();
    if (document.visibilityState === 'hidden') session.flush();
  });

  app.ticker.add((t) => {
    const dt = t.deltaMS / 1000;
    const now = Date.now();
    camera.update(dt);
    grid.update(dt);
    objectView.update(dt);
    placementPreview.update(dt);
    fieldView.sync(session.state.objects, now, currentDepths);
    fieldView.update(dt);
    animalView.update(dt);
    stationBadges.update(dt);
    fieldEffects.update(dt);
    fieldTool.tick(now);
    objectBar.tick(now);
    stationPanel.tick(now);
    standModal.tick(now);
    placeControls.tick();
    syncGuideSuppressed();
    applyCamera(world.root, camera, app.renderer.resolution, app.screen.width, app.screen.height);
    coverView();
    atmosphere.update(dt, currentViewRect);
    if (root.dataset['kamera'] !== camera.state) root.dataset['kamera'] = camera.state;
    if (trace) { const v = camera.view; trace.push({ t: performance.now(), cx: v.cx, cy: v.cy, z: v.zoom }); if (trace.length > 20000) trace.splice(0, 10000); }
  });
  applyCamera(world.root, camera, app.renderer.resolution, app.screen.width, app.screen.height);
  coverView();

  watchOrientation((portrait) => {
    paused = portrait;
    syncSoundPause();
    if (portrait) app.ticker.stop(); else app.ticker.start();
    root.dataset['pausiert'] = portrait ? '1' : '0';
  });
  watchFirstSeconds(app, q);
  attachMobileFullscreen();

  app.render();

  root.dataset['ebenen'] = layerOrder(world).join(',');
  root.dataset['aufloesung'] = String(q);
  root.dataset['inhalte'] = String(Object.keys(CONTENT.items).length);
  root.dataset['startms'] = String(Math.round(performance.now() - t0));
  loading.progress(1);
  await loading.close();
  fieldView.enableAmbient();
  animalView.enableAmbient();
  stationBadges.enableAmbient();
  atmosphere.enableAmbient();
  root.dataset['bereit'] = '1';
  void registerServiceWorker(q, () => { root.dataset['sw'] = 'bereit'; });
}

start().catch((e: unknown) => {
  console.error('Winterhof konnte nicht starten', e);
  const tip = document.getElementById('laden-tipp');
  if (tip) tip.textContent = 'Das Spiel konnte nicht starten. Bitte lade die Seite neu.';
  document.getElementById('laden')?.classList.add('bereit');   // Meldung sichtbar machen, auch wenn das Motiv fehlt
});
