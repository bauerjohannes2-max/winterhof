import { describe, expect, it } from 'vitest';
import { harvestToneHz, SoundEngine } from '../../src/render/audio/sound';

describe('SoundEngine & Web-Audio-Synthese', () => {
  it('arbeitet ohne Browser-AudioContext fehlerfrei als stiller Fallback', () => {
    const sfx = new SoundEngine();
    expect(sfx.isSfxEnabled).toBe(true);
    expect(sfx.isMusicEnabled).toBe(false);

    sfx.unlock();
    sfx.playTap();
    sfx.playHarvest(3);
    sfx.playPlant();
    sfx.playCollect();
    sfx.playCraft();
    sfx.playPlace();
    sfx.playClear();
    sfx.playOrderDelivered();
    sfx.playGondolaCrate();
    sfx.playGondolaDepart();
    sfx.playLevelUp();
    sfx.playError();
    sfx.destroy();
  });

  it('schaltet Settings und Pause sauber um', () => {
    const sfx = new SoundEngine();
    sfx.setSettings(false, true);
    expect(sfx.isSfxEnabled).toBe(false);
    expect(sfx.isMusicEnabled).toBe(true);
    sfx.setPaused(true);
    expect(sfx.isPaused).toBe(true);
    sfx.setPaused(false);
    expect(sfx.isPaused).toBe(false);
    sfx.destroy();
  });

  it('erhoeht die Ernte-Tonhoehe sanft entlang der Pentatonik-Combo', () => {
    const t0 = harvestToneHz(0);
    const t3 = harvestToneHz(3);
    const t99 = harvestToneHz(99);
    expect(t3).toBeGreaterThan(t0);
    expect(t99).toBeGreaterThanOrEqual(t3);
  });
});
