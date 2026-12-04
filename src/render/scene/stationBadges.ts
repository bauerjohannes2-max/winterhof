// ============================================================================
// Werkstatt-Fertig-Plaketten (Baustein 15, Ebene `effekte`)
// Zeigt über ausgepackten Werkstätten mit fertigen Produkten eine sanft
// schwebende, kontrastreiche Korb-/Stern-Plakette (0 Draw Calls wenn nichts fertig).
// ============================================================================
import { Container, Graphics } from 'pixi.js';
import type { MapObject, StationObject } from '../../core';
import { TILE_W } from './iso';
import { placement } from './objects';

interface StationBadge {
  readonly node: Container;
  baseX: number;
  baseY: number;
  phase: number;
  readyCount: number;
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function createBadgeGraphic(): Container {
  const box = new Container({ label: 'werkstatt-plakette' });
  const g = new Graphics();
  // Warme goldene Sprechblase mit dunklem Holzrand + grünem Häkchen
  g.circle(0, 0, 18).fill({ color: 0xffd754 }).stroke({ color: 0x3a1906, width: 3 });
  g.circle(0, -1, 13.5).fill({ color: 0xfff7cf });
  g.moveTo(-6, -0.5).lineTo(-1.5, 4.5).lineTo(7, -5.5).stroke({ color: 0x2a7f14, width: 3.8, cap: 'round', join: 'round' });
  box.addChild(g);
  return box;
}

export class StationBadgeView {
  readonly view = new Container({ label: 'werkstatt-plaketten' });
  private readonly badges = new Map<string, StationBadge>();
  private ambientActive = false;
  private clock = 0;

  constructor(objects: readonly MapObject[]) {
    this.sync(objects);
  }

  enableAmbient(): void {
    this.ambientActive = true;
  }

  sync(objects: readonly MapObject[]): void {
    const seen = new Set<string>();
    let idx = 0;
    for (const obj of objects) {
      if (obj.kind !== 'station') continue;
      const st = obj as StationObject;
      seen.add(st.id);
      const p = placement(st);
      const bx = p.ground.x;
      const by = p.ground.y - p.height - TILE_W * 0.12;
      let entry = this.badges.get(st.id);
      if (!entry) {
        const node = createBadgeGraphic();
        node.position.set(bx, by);
        this.view.addChild(node);
        entry = { node, baseX: bx, baseY: by, phase: idx * 0.9, readyCount: 0 };
        this.badges.set(st.id, entry);
      } else {
        entry.baseX = bx;
        entry.baseY = by;
      }
      entry.readyCount = st.wrapped ? 0 : st.ready.length;
      entry.node.visible = entry.readyCount > 0;
      if (entry.node.visible) entry.node.position.set(entry.baseX, entry.baseY);
      idx++;
    }
    for (const [id, entry] of this.badges) {
      if (seen.has(id)) continue;
      this.view.removeChild(entry.node);
      entry.node.destroy({ children: true });
      this.badges.delete(id);
    }
  }

  update(dt: number): void {
    if (!this.ambientActive || dt <= 0 || reducedMotion()) return;
    this.clock += Math.min(dt, 0.05);
    for (const entry of this.badges.values()) {
      if (!entry.node.visible) continue;
      const bob = Math.sin(this.clock * 3.1 + entry.phase) * 5;
      entry.node.position.set(entry.baseX, entry.baseY + bob);
    }
  }
}
