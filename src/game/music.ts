import { DifficultyId, GameState } from './types';

export type MusicMode = 'title' | 'easy' | 'normal' | 'hard' | 'impossible' | 'super' | 'off';

interface TrackConfig {
  bpm: number;
  bassLine: number[]; // MIDI notes (0 = rest)
  melody: number[]; // MIDI notes (0 = rest)
  arp: number[]; // MIDI notes (0 = rest)
  leadType: OscillatorType;
  bassType: OscillatorType;
  filterCutoff: number;
  kickPattern: number[]; // 16-step (0 or 1)
  snarePattern: number[];
  hatPattern: number[];
  swing: number;
}

const MIDI_TO_HZ = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

// Catchy arcade melodies crafted per stage theme & difficulty
const TRACKS: Record<Exclude<MusicMode, 'off'>, TrackConfig> = {
  title: {
    bpm: 112,
    // C major breezy sky-island bounce
    bassLine: [
      48, 0, 55, 0, 48, 0, 52, 0,
      45, 0, 52, 0, 45, 0, 48, 0,
      41, 0, 48, 0, 41, 0, 45, 0,
      43, 0, 50, 0, 43, 0, 47, 0,
    ],
    melody: [
      72, 0, 76, 79, 0, 76, 74, 0,
      72, 0, 69, 72, 0, 76, 0, 0,
      69, 0, 72, 77, 0, 76, 74, 0,
      71, 0, 74, 79, 0, 74, 0, 0,
    ],
    arp: [
      60, 64, 67, 72, 60, 64, 67, 72,
      57, 60, 64, 69, 57, 60, 64, 69,
      53, 57, 60, 65, 53, 57, 60, 65,
      55, 59, 62, 67, 55, 59, 62, 67,
    ],
    leadType: 'triangle',
    bassType: 'triangle',
    filterCutoff: 2400,
    kickPattern:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatPattern:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
    swing: 0.02,
  },
  easy: {
    bpm: 122,
    // F major cheerful forest arcade run
    bassLine: [
      41, 0, 48, 0, 41, 0, 45, 0,
      43, 0, 50, 0, 43, 0, 46, 0,
      45, 0, 52, 0, 45, 0, 48, 0,
      46, 0, 53, 0, 48, 0, 55, 0,
    ],
    melody: [
      69, 72, 77, 0, 76, 74, 72, 0,
      74, 77, 79, 0, 77, 74, 72, 0,
      76, 79, 81, 0, 79, 76, 74, 0,
      77, 0, 79, 0, 81, 79, 76, 0,
    ],
    arp: [
      65, 69, 72, 69, 65, 69, 72, 69,
      67, 70, 74, 70, 67, 70, 74, 70,
      69, 72, 76, 72, 69, 72, 76, 72,
      70, 74, 77, 74, 72, 76, 79, 76,
    ],
    leadType: 'triangle',
    bassType: 'sawtooth',
    filterCutoff: 2800,
    kickPattern:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hatPattern:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    swing: 0.015,
  },
  normal: {
    bpm: 132,
    // G major energetic canyon sky-dive
    bassLine: [
      43, 43, 55, 0, 43, 43, 50, 0,
      40, 40, 52, 0, 40, 40, 47, 0,
      48, 48, 60, 0, 48, 48, 55, 0,
      45, 45, 57, 0, 50, 50, 54, 0,
    ],
    melody: [
      79, 0, 74, 79, 83, 0, 81, 79,
      76, 0, 79, 76, 74, 0, 71, 0,
      72, 76, 79, 0, 84, 83, 79, 0,
      81, 79, 78, 76, 74, 0, 78, 0,
    ],
    arp: [
      67, 71, 74, 79, 67, 71, 74, 79,
      64, 67, 71, 76, 64, 67, 71, 76,
      60, 64, 67, 72, 60, 64, 67, 72,
      62, 66, 69, 74, 62, 66, 69, 74,
    ],
    leadType: 'square',
    bassType: 'sawtooth',
    filterCutoff: 2400,
    kickPattern:  [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hatPattern:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1],
    swing: 0.01,
  },
  hard: {
    bpm: 142,
    // D minor / aurora glacier arcade rush
    bassLine: [
      38, 38, 50, 38, 38, 38, 50, 41,
      46, 46, 58, 46, 46, 46, 58, 48,
      48, 48, 60, 48, 48, 48, 60, 45,
      45, 45, 57, 45, 45, 49, 52, 55,
    ],
    melody: [
      74, 0, 77, 81, 86, 0, 84, 81,
      82, 0, 81, 79, 77, 0, 74, 0,
      79, 0, 81, 84, 88, 0, 84, 81,
      81, 0, 79, 76, 73, 76, 81, 0,
    ],
    arp: [
      62, 65, 69, 74, 62, 65, 69, 74,
      58, 62, 65, 70, 58, 62, 65, 70,
      60, 64, 67, 72, 60, 64, 67, 72,
      57, 61, 64, 69, 57, 61, 64, 69,
    ],
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    filterCutoff: 3000,
    kickPattern:  [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hatPattern:   [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1],
    swing: 0,
  },
  impossible: {
    bpm: 156,
    // E minor intense cosmic boss-rush
    bassLine: [
      40, 40, 52, 40, 40, 52, 40, 43,
      40, 40, 52, 40, 48, 48, 47, 45,
      43, 43, 55, 43, 43, 55, 43, 47,
      48, 48, 60, 48, 47, 47, 59, 47,
    ],
    melody: [
      76, 79, 83, 88, 86, 83, 79, 83,
      84, 83, 79, 76, 79, 0, 83, 0,
      86, 83, 79, 74, 79, 83, 86, 88,
      84, 83, 81, 79, 78, 81, 83, 0,
    ],
    arp: [
      64, 67, 71, 76, 64, 67, 71, 76,
      64, 67, 72, 76, 64, 67, 72, 76,
      67, 71, 74, 79, 67, 71, 74, 79,
      66, 69, 71, 75, 66, 69, 71, 75,
    ],
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    filterCutoff: 3400,
    kickPattern:  [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    snarePattern: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1],
    hatPattern:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    swing: 0,
  },
  super: {
    bpm: 162,
    // Bright heroic star-mode fever riff
    bassLine: [
      48, 0, 60, 48, 50, 0, 62, 50,
      52, 0, 64, 52, 53, 0, 65, 53,
      55, 0, 67, 55, 53, 0, 65, 53,
      52, 0, 64, 52, 55, 55, 59, 62,
    ],
    melody: [
      84, 84, 0, 88, 91, 0, 88, 84,
      86, 86, 0, 89, 93, 0, 89, 86,
      88, 0, 91, 96, 95, 91, 88, 84,
      86, 88, 89, 91, 96, 0, 91, 0,
    ],
    arp: [
      72, 76, 79, 84, 74, 77, 81, 86,
      76, 79, 83, 88, 77, 81, 84, 89,
      79, 83, 86, 91, 77, 81, 84, 89,
      76, 79, 84, 88, 79, 83, 86, 91,
    ],
    leadType: 'square',
    bassType: 'sawtooth',
    filterCutoff: 3800,
    kickPattern:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snarePattern: [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0],
    hatPattern:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    swing: 0,
  },
};

export class MusicSequencer {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private mode: MusicMode = 'off';
  private paused: boolean = false;
  private muted: boolean = false;
  private bgmVolume: number = 0.28;

  private schedulerId: number | null = null;
  private nextNoteTime: number = 0;
  private currentStep: number = 0;
  private speedBoost: number = 1.0;

  constructor() {
    try {
      const saved = localStorage.getItem('koala_drop_bgm_muted');
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      // ignore storage errors
    }
  }

  public init(ctx: AudioContext, destination: AudioNode, noiseBuffer: AudioBuffer): void {
    if (this.ctx) return;
    this.ctx = ctx;
    this.noiseBuffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3200;
    filter.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : this.bgmVolume;

    filter.connect(gain);
    gain.connect(destination);

    this.musicFilter = filter;
    this.musicBus = gain;

    if (this.mode !== 'off') {
      this.startScheduler();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('koala_drop_bgm_muted', String(muted));
    } catch {
      // ignore storage errors
    }
    this.applyBusState();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public syncState(
    gameState: GameState,
    difficulty: DifficultyId,
    isSuper: boolean,
    speedMultiplier: number
  ): void {
    this.speedBoost = Math.max(1.0, Math.min(1.18, 1 + (speedMultiplier - 1) * 0.08));
    let desired: MusicMode = 'off';
    let paused = false;

    if (gameState === 'TITLE_MENU') {
      desired = 'title';
    } else if (gameState === 'PLAYING') {
      desired = isSuper ? 'super' : difficulty;
    } else if (gameState === 'PAUSED') {
      desired = isSuper ? 'super' : difficulty;
      paused = true;
    } else {
      // CLEAR or GAME_OVER: stop loop cleanly so victory/defeat jingles stand out
      desired = 'off';
    }

    const modeChanged = desired !== this.mode;
    const pausedChanged = paused !== this.paused;
    this.mode = desired;
    this.paused = paused;

    if (modeChanged) {
      if (desired === 'off') {
        this.stopScheduler();
      } else {
        if (desired === 'super' || this.currentStep >= 32) {
          this.currentStep = 0;
        }
        if (this.ctx) {
          this.nextNoteTime = Math.max(this.ctx.currentTime + 0.04, this.nextNoteTime);
          this.startScheduler();
        }
      }
    }

    if (modeChanged || pausedChanged) {
      this.applyBusState();
    }
  }

  public stop(): void {
    this.mode = 'off';
    this.paused = false;
    this.stopScheduler();
    this.applyBusState();
  }

  private applyBusState(): void {
    if (!this.ctx || !this.musicBus || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    const targetGain =
      this.muted || this.mode === 'off'
        ? 0
        : this.paused
        ? this.bgmVolume * 0.34
        : this.mode === 'super'
        ? this.bgmVolume * 1.12
        : this.bgmVolume;
    const targetCutoff = this.paused
      ? 680
      : this.mode === 'off'
      ? 2400
      : TRACKS[this.mode].filterCutoff;

    this.musicBus.gain.setTargetAtTime(targetGain, now, 0.08);
    this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.1);
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || !this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => this.schedulerTick(), 28);
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private schedulerTick(): void {
    if (!this.ctx || this.mode === 'off' || this.ctx.state !== 'running') return;
    const lookahead = 0.12;
    const track = TRACKS[this.mode];
    const effectiveBpm =
      this.mode === 'title' ? track.bpm : track.bpm * this.speedBoost;
    const sixteenth = 60 / effectiveBpm / 4;

    // Resync gracefully if tab was backgrounded
    if (this.nextNoteTime < this.ctx.currentTime - 0.18) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const swingOffset = this.currentStep % 2 === 1 ? sixteenth * track.swing : 0;
      const playTime = this.nextNoteTime + swingOffset;
      if (!this.muted) {
        this.scheduleStep(this.currentStep, playTime, sixteenth, track);
      }
      this.nextNoteTime += sixteenth;
      this.currentStep = (this.currentStep + 1) % 32;
    }
  }

  private scheduleStep(
    step: number,
    time: number,
    dur: number,
    track: TrackConfig
  ): void {
    if (!this.ctx || !this.musicFilter) return;

    const drumStep = step % 16;

    // Bass
    const bassMidi = track.bassLine[step];
    if (bassMidi > 0) {
      this.playBassNote(MIDI_TO_HZ(bassMidi), time, dur * 1.65, track.bassType);
    }

    // Melody
    const melMidi = track.melody[step];
    if (melMidi > 0) {
      this.playLeadNote(MIDI_TO_HZ(melMidi), time, dur * 1.55, track.leadType);
    }

    // Sparkling chord arpeggio
    const arpMidi = track.arp[step];
    if (arpMidi > 0) {
      this.playArpNote(MIDI_TO_HZ(arpMidi), time, dur * 0.85, step);
    }

    // Drums
    if (track.kickPattern[drumStep]) {
      this.playKick(time);
    }
    if (track.snarePattern[drumStep]) {
      this.playSnare(time);
    }
    if (track.hatPattern[drumStep]) {
      this.playHat(time, drumStep % 4 === 2 ? 0.06 : 0.036);
    }
  }

  private playBassNote(freq: number, time: number, dur: number, type: OscillatorType): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(type === 'sawtooth' ? 540 : 420, time);
    filt.frequency.exponentialRampToValueAtTime(160, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicFilter);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playLeadNote(freq: number, time: number, dur: number, type: OscillatorType): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    // Subtle detuned chorus voice for lush commercial synth sheen
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq * 1.004, time);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(type === 'triangle' ? 2800 : 2100, time);
    filt.frequency.exponentialRampToValueAtTime(900, time + dur);

    const peak = type === 'triangle' ? 0.14 : 0.085;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filt);
    sub.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicFilter);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  private playArpNote(freq: number, time: number, dur: number, step: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.042, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    if (typeof this.ctx.createStereoPanner === 'function') {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = Math.sin(step * 0.9) * 0.45;
      osc.connect(gain);
      gain.connect(pan);
      pan.connect(this.musicFilter);
    } else {
      osc.connect(gain);
      gain.connect(this.musicFilter);
    }

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playSnare(time: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, time);
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicFilter);
    src.start(time, Math.random() * 0.5);
    src.stop(time + 0.11);

    // Subtle snare body snap
    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(95, time + 0.055);
    bGain.gain.setValueAtTime(0.08, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.065);
    body.connect(bGain);
    bGain.connect(this.musicFilter);
    body.start(time);
    body.stop(time + 0.075);
  }

  private playHat(time: number, volume: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7200, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.042);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicFilter);
    src.start(time, Math.random() * 0.5);
    src.stop(time + 0.05);
  }
}
