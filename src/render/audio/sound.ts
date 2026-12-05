// ============================================================================
// Prozedurales Web-Audio-SFX-&-Spieluhr-System (Baustein 16, Entsch. 90)
// - Keine externen Audio-Dateien (0 KB Asset-Größe, 100 % offline, 0 Konsolenfehler)
// - Weiche, warme, gemütliche Alpen-Weihnachtsklänge mit sanften Hüllkurven
// - Optionale ruhige Winter-Spieluhr (F-Dur-Pentatonik) bei `music === true`
// ============================================================================

/** F-Dur-Pentatonik-Frequenzen (Hz) für Combo-Ernte und Winter-Spieluhr */
const HARVEST_SCALE_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66] as const;

/** Ruhige 16-Schritt-Winter-Spieluhrmelodie (F4, G4, A4, C5, D5, F5) */
const MUSIC_BOX_NOTES: readonly (number | null)[] = [
  523.25, 440.0, 392.0, 349.23,
  392.0, 440.0, 523.25, null,
  587.33, 523.25, 440.0, 392.0,
  440.0, 392.0, 349.23, null
];

/** Berechnet die Ernte-Tonhöhe je Wisch-Combo (deterministisch testbar). */
export function harvestToneHz(combo = 0): number {
  const idx = Math.max(0, Math.min(HARVEST_SCALE_HZ.length - 1, Math.floor(combo)));
  return HARVEST_SCALE_HZ[idx] ?? 523.25;
}

type AudioCtxCtor = new () => AudioContext;

function resolveAudioContextCtor(): AudioCtxCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioCtxCtor; webkitAudioContext?: AudioCtxCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = false;
  private paused = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;

  get isSfxEnabled(): boolean { return this.sfxEnabled; }
  get isMusicEnabled(): boolean { return this.musicEnabled; }
  get isPaused(): boolean { return this.paused; }

  setSettings(sfx: boolean, music: boolean): void {
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    this.syncMusicLoop();
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (this.ctx) {
      try {
        if (paused && this.ctx.state === 'running') void this.ctx.suspend();
        else if (!paused && this.ctx.state === 'suspended') void this.ctx.resume();
      } catch {
        // Stiller Fallback auf restriktiven Browsern
      }
    }
    this.syncMusicLoop();
  }

  /** Aktiviert den AudioContext nach der ersten echten Nutzer-Interaktion. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = resolveAudioContextCtor();
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended' && !this.paused) {
      try {
        void this.ctx.resume();
      } catch {
        // Ignorieren
      }
    }
    this.syncMusicLoop();
  }

  playTap(): void {
    this.tone(330, 220, 0.055, 'triangle', 0.08);
  }

  playHarvest(combo = 0): void {
    const f = harvestToneHz(combo);
    this.tone(f * 0.92, f * 1.06, 0.09, 'sine', 0.11);
  }

  playPlant(): void {
    this.tone(240, 340, 0.07, 'sine', 0.09);
  }

  playCollect(): void {
    this.tone(659.25, 659.25, 0.14, 'sine', 0.10, 0);
    this.tone(880.0, 880.0, 0.19, 'sine', 0.10, 0.065);
    this.tone(1760.0, 1760.0, 0.15, 'sine', 0.03, 0.065);
  }

  playCraft(): void {
    this.tone(293.66, 329.63, 0.08, 'triangle', 0.09, 0);
    this.tone(392.0, 440.0, 0.11, 'sine', 0.09, 0.055);
  }

  playPlace(): void {
    this.tone(190, 115, 0.075, 'triangle', 0.12);
  }

  playClear(): void {
    this.noiseBurst(0.11, 1300, 0.06);
    this.tone(587.33, 783.99, 0.14, 'sine', 0.09, 0.03);
  }

  playOrderDelivered(): void {
    this.tone(523.25, 523.25, 0.13, 'sine', 0.09, 0);
    this.tone(659.25, 659.25, 0.14, 'sine', 0.09, 0.07);
    this.tone(783.99, 783.99, 0.22, 'sine', 0.11, 0.14);
  }

  playGondolaCrate(): void {
    this.tone(440.0, 523.25, 0.09, 'triangle', 0.10, 0);
    this.tone(659.25, 659.25, 0.13, 'sine', 0.09, 0.055);
  }

  playGondolaDepart(): void {
    this.tone(392.0, 392.0, 0.15, 'sine', 0.10, 0);
    this.tone(493.88, 493.88, 0.16, 'sine', 0.10, 0.09);
    this.tone(587.33, 587.33, 0.20, 'sine', 0.10, 0.18);
    this.tone(783.99, 783.99, 0.30, 'sine', 0.11, 0.27);
  }

  playLevelUp(): void {
    this.tone(523.25, 523.25, 0.15, 'sine', 0.10, 0);
    this.tone(659.25, 659.25, 0.15, 'sine', 0.10, 0.09);
    this.tone(783.99, 783.99, 0.17, 'sine', 0.10, 0.18);
    this.tone(1046.5, 1046.5, 0.36, 'sine', 0.12, 0.27);
  }

  playError(): void {
    this.tone(215, 160, 0.12, 'triangle', 0.08);
  }

  destroy(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignorieren
      }
      this.ctx = null;
    }
  }

  private readyCtx(): AudioContext | null {
    if (!this.ctx || this.paused || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durSec: number,
    type: OscillatorType,
    peakGain: number,
    delaySec = 0,
    ignoreSfxFlag = false
  ): void {
    if (!ignoreSfxFlag && !this.sfxEnabled) return;
    const ctx = this.readyCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + durSec);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain, t0 + Math.min(0.014, durSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + durSec + 0.015);
    } catch {
      // Stiller Fallback
    }
  }

  private noiseBurst(durSec: number, cutoffHz: number, peakGain: number): void {
    if (!this.sfxEnabled) return;
    const ctx = this.readyCtx();
    if (!ctx) return;
    try {
      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durSec));
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        ch[i] = (((i * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cutoffHz;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      const t0 = ctx.currentTime;
      gain.gain.setValueAtTime(peakGain, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + durSec + 0.01);
    } catch {
      // Stiller Fallback
    }
  }

  private syncMusicLoop(): void {
    const shouldPlay = this.musicEnabled && !this.paused && this.ctx !== null;
    if (!shouldPlay) {
      if (this.musicTimer !== null) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return;
    }
    if (this.musicTimer !== null) return;
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || this.paused) return;
      const note = MUSIC_BOX_NOTES[this.musicStep % MUSIC_BOX_NOTES.length];
      this.musicStep++;
      if (note) {
        this.tone(note, note, 0.48, 'sine', 0.038, 0, true);
        this.tone(note * 2, note * 2, 0.32, 'sine', 0.010, 0, true);
      }
    }, 680);
  }
}
