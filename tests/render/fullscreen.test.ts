import { describe, expect, it } from 'vitest';
import { shouldAutoFullscreen } from '../../src/render/boot/fullscreen';

describe('Handy-Vollbild-Erkennung (Entscheidung 24)', () => {
  it('aktiviert Vollbild nur im normalen Browser auf Android-Touchgeräten', () => {
    expect(shouldAutoFullscreen({
      fullscreenEnabled: true,
      coarsePointer: true,
      isAndroid: true,
      standalone: false,
      inFullscreen: false
    })).toBe(true);
  });

  it('bleibt auf Desktop, iOS und bereits installierten Apps aus', () => {
    expect(shouldAutoFullscreen({
      fullscreenEnabled: true,
      coarsePointer: false,
      isAndroid: false,
      standalone: false,
      inFullscreen: false
    })).toBe(false);

    expect(shouldAutoFullscreen({
      fullscreenEnabled: true,
      coarsePointer: true,
      isAndroid: false,
      standalone: false,
      inFullscreen: false
    })).toBe(false);

    expect(shouldAutoFullscreen({
      fullscreenEnabled: true,
      coarsePointer: true,
      isAndroid: true,
      standalone: true,
      inFullscreen: false
    })).toBe(false);

    expect(shouldAutoFullscreen({
      fullscreenEnabled: false,
      coarsePointer: true,
      isAndroid: true,
      standalone: false,
      inFullscreen: false
    })).toBe(false);
  });
});
