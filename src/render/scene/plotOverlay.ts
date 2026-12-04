// ============================================================================
// Grundstücks-Markierung in der Welt (Baustein 15, Ebene `auswahl`)
// Zeigt beim Antippen eines kaufbaren oder gesperrten 6×6-Landstücks die
// exakte isometrische Raute mit klarer Farbgebung (Grün/Gold vs. Gesperrt).
// ============================================================================
import { Graphics } from 'pixi.js';
import type { Plot, PlotStatus } from '../../core';
import { gridToWorld } from './iso';

export class PlotOverlay {
  readonly view = new Graphics({ label: 'land-markierung' });

  constructor() {
    this.view.visible = false;
  }

  show(plot: Plot, status: PlotStatus): void {
    const a = gridToWorld(plot.x0, plot.y0);
    const b = gridToWorld(plot.x1 + 1, plot.y0);
    const c = gridToWorld(plot.x1 + 1, plot.y1 + 1);
    const d = gridToWorld(plot.x0, plot.y1 + 1);

    const fill = status === 'buyable' ? 0x6ce34f : status === 'level' ? 0xf5a61a : 0x7d95b0;
    const stroke = status === 'buyable' ? 0xffeb7a : status === 'level' ? 0xfff0b0 : 0xd0e2f5;

    this.view.clear();
    this.view
      .moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .lineTo(c.x, c.y)
      .lineTo(d.x, d.y)
      .closePath()
      .fill({ color: fill, alpha: 0.24 })
      .stroke({ color: stroke, width: 3.5, alpha: 0.92 });
    this.view.visible = true;
  }

  clear(): void {
    this.view.clear();
    this.view.visible = false;
  }
}
