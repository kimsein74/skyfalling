// Studio-tuned procedural Web Audio API SFX & BGM engine
// Includes stereo impulse reverb, warm dynamics bus, FM bell harmonics, stereo panning, and adaptive BGM.

import { MusicSequencer } from './music';
import { DifficultyId, GameState } from './types';

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;

  public readonly music = new MusicSequencer();

  // Dual-layer continuous wind rush
  private windLowGain: GainNode | null = null;
  private windLowFilter: BiquadFilterNode | null = null;
  private windHighGain: GainNode | null = null;
  private windHighFilter: BiquadFilterNode | null = null;
  private windStarted: boolean = false;

  // Super Koala shimmering aura drone
  private superOsc: OscillatorNode | null = null;
  private superSubOsc: OscillatorNode | null = null;
  private superGain: GainNode | null = null;
  private superFilter: BiquadFilterNode | null = null;

  private lastWhooshTime: number = 0;

  constructor() {
    try {
      const saved = localStorage.getItem('koala_drop_muted');
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      // ignore storage errors
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isBgmMuted(): boolean {
    return this.music.isMuted();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('koala_drop_muted', String(muted));
    } catch {
      // ignore storage errors
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, this.ctx.currentTime, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public toggleBgmMute(): boolean {
    this.unlock();
    return this.music.toggleMute();
  }

  public syncMusic(
    gameState: GameState,
    difficulty: DifficultyId,
    isSuper: boolean,
    speedMultiplier: number
  ): void {
    this.music.syncState(gameState, difficulty, isSuper, speedMultiplier);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Studio-style master EQ + compressor bus
      const lowShelf = this.ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 140;
      lowShelf.gain.value = 2.5;

      const airShelf = this.ctx.createBiquadFilter();
      airShelf.type = 'highshelf';
      airShelf.frequency.value = 5200;
      airShelf.gain.value = 1.8;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -13;
      compressor.knee.value = 16;
      compressor.ratio.value = 4.2;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.88;

      lowShelf.connect(airShelf);
      airShelf.connect(compressor);
      compressor.connect(master);
      master.connect(this.ctx.destination);
      this.masterGain = master;

      const sfxBus = this.ctx.createGain();
      sfxBus.gain.value = 0.92;
      sfxBus.connect(lowShelf);
      this.sfxBus = sfxBus;

      // Subtle stereo room reverb for arcade sheen
      const reverb = this.ctx.createConvolver();
      reverb.buffer = this.createReverbImpulse(0.95, 2.8);
      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.22;
      reverb.connect(reverbWet);
      reverbWet.connect(lowShelf);

      const reverbSend = this.ctx.createGain();
      reverbSend.gain.value = 0.35;
      reverbSend.connect(reverb);
      this.reverbSend = reverbSend;

      // Reusable noise buffer (2s)
      const length = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;

      this.startAmbientLoops(sfxBus);
      this.music.init(this.ctx, lowShelf, buffer);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createReverbImpulse(duration: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        channel[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  private routeNode(node: AudioNode, pan: number = 0, wetAmount: number = 0.18): void {
    if (!this.ctx || !this.sfxBus) return;
    let target: AudioNode = node;
    if (pan !== 0 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(panner);
      target = panner;
    }
    target.connect(this.sfxBus);
    if (wetAmount > 0 && this.reverbSend) {
      const send = this.ctx.createGain();
      send.gain.value = wetAmount;
      target.connect(send);
      send.connect(this.reverbSend);
    }
  }

  private startAmbientLoops(destination: AudioNode): void {
    if (!this.ctx || this.windStarted || !this.noiseBuffer) return;
    this.windStarted = true;

    const lowNoise = this.ctx.createBufferSource();
    lowNoise.buffer = this.noiseBuffer;
    lowNoise.loop = true;

    const lowFilter = this.ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.value = 260;
    lowFilter.Q.value = 1.05;

    const lowGain = this.ctx.createGain();
    lowGain.gain.value = 0;

    lowNoise.connect(lowFilter);
    lowFilter.connect(lowGain);
    lowGain.connect(destination);
    lowNoise.start();

    this.windLowFilter = lowFilter;
    this.windLowGain = lowGain;

    const highNoise = this.ctx.createBufferSource();
    highNoise.buffer = this.noiseBuffer;
    highNoise.loop = true;

    const highFilter = this.ctx.createBiquadFilter();
    highFilter.type = 'bandpass';
    highFilter.frequency.value = 740;
    highFilter.Q.value = 1.8;

    const highGain = this.ctx.createGain();
    highGain.gain.value = 0;

    highNoise.connect(highFilter);
    highFilter.connect(highGain);
    highGain.connect(destination);
    highNoise.start();

    this.windHighFilter = highFilter;
    this.windHighGain = highGain;

    // Dual-oscillator heroic aura hum for Super Koala mode
    const superOsc = this.ctx.createOscillator();
    superOsc.type = 'sawtooth';
    superOsc.frequency.value = 196;

    const superSubOsc = this.ctx.createOscillator();
    superSubOsc.type = 'triangle';
    superSubOsc.frequency.value = 293.66;

    const superFilter = this.ctx.createBiquadFilter();
    superFilter.type = 'lowpass';
    superFilter.frequency.value = 560;
    superFilter.Q.value = 2.0;

    const superGain = this.ctx.createGain();
    superGain.gain.value = 0;

    superOsc.connect(superFilter);
    superSubOsc.connect(superFilter);
    superFilter.connect(superGain);
    superGain.connect(destination);
    superOsc.start();
    superSubOsc.start();

    this.superOsc = superOsc;
    this.superSubOsc = superSubOsc;
    this.superFilter = superFilter;
    this.superGain = superGain;
  }

  public updateWind(active: boolean, speedRatio: number, isSuper: boolean = false): void {
    if (
      !this.ctx ||
      !this.windLowGain ||
      !this.windLowFilter ||
      !this.windHighGain ||
      !this.windHighFilter
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.windLowGain.gain.setTargetAtTime(0, now, 0.14);
      this.windHighGain.gain.setTargetAtTime(0, now, 0.12);
      if (this.superGain) this.superGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }
    const clamped = Math.max(0.2, Math.min(2.4, speedRatio));
    this.windLowFilter.frequency.setTargetAtTime(185 + clamped * 160, now, 0.1);
    this.windLowGain.gain.setTargetAtTime(0.02 + clamped * 0.018, now, 0.12);

    this.windHighFilter.frequency.setTargetAtTime(540 + clamped * 400, now, 0.1);
    this.windHighGain.gain.setTargetAtTime(0.006 + clamped * 0.009, now, 0.12);

    if (this.superGain && this.superFilter && this.superOsc && this.superSubOsc) {
      if (isSuper) {
        const wobble = Math.sin(now * 10) * 140;
        this.superOsc.frequency.setTargetAtTime(196 + clamped * 20, now, 0.12);
        this.superSubOsc.frequency.setTargetAtTime(293.66 + clamped * 28, now, 0.12);
        this.superFilter.frequency.setTargetAtTime(540 + wobble, now, 0.08);
        this.superGain.gain.setTargetAtTime(0.02, now, 0.12);
      } else {
        this.superGain.gain.setTargetAtTime(0, now, 0.16);
      }
    }
  }

  private playNoiseBurst(
    startTime: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number = 1.0,
    pan: number = 0,
    wet: number = 0.2
  ): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    this.routeNode(gain, pan, wet);

    src.start(startTime, Math.random() * 0.8);
    src.stop(startTime + duration + 0.03);
  }

  // Crystalline FM bell helper used for commercial-quality pickups, chimes, and combos
  private playFmBell(
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    modRatio: number = 2.0,
    modIndex: number = 1.4,
    pan: number = 0,
    wet: number = 0.45
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, startTime);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * modRatio, startTime);
    modGain.gain.setValueAtTime(freq * modIndex, startTime);
    modGain.gain.exponentialRampToValueAtTime(1, startTime + duration * 0.6);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(gain);
    this.routeNode(gain, pan, wet);

    carrier.start(startTime);
    mod.start(startTime);
    carrier.stop(startTime + duration + 0.03);
    mod.stop(startTime + duration + 0.03);
  }

  public playClick(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const pitch = randRange(0.96, 1.05);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(1120 * pitch, now + 0.04);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    osc.connect(gain);
    this.routeNode(gain, 0, 0.14);
    osc.start(now);
    osc.stop(now + 0.08);

    // Subtle mechanical key snap
    this.playNoiseBurst(now, 0.02, 0.045, 'highpass', 3000, 4200, 1.2, 0, 0.05);
  }

  public playStartGame(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    // Punchy launch kick
    const kick = this.ctx.createOscillator();
    const kGain = this.ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(160, now);
    kick.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    kGain.gain.setValueAtTime(0.28, now);
    kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    kick.connect(kGain);
    this.routeNode(kGain, 0, 0.15);
    kick.start(now);
    kick.stop(now + 0.28);

    // Commercial arcade confirm chord
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playFmBell(freq, now + i * 0.042, 0.36, 0.11, 2.0, 0.85, (i - 1.5) * 0.25, 0.48);
    });

    // Sky-plunge air rush sweep
    this.playNoiseBurst(now + 0.06, 0.45, 0.13, 'bandpass', 2400, 260, 1.5, 0, 0.3);
  }

  public playPause(paused: boolean): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const notes = paused ? [783.99, 523.25] : [523.25, 783.99];
    notes.forEach((freq, i) => {
      this.playFmBell(freq, now + i * 0.058, 0.22, 0.1, 2.0, 0.6, paused ? -0.15 : 0.15, 0.35);
    });
  }

  public playDodgeWhoosh(pan: number = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    if (now - this.lastWhooshTime < 0.22) return;
    this.lastWhooshTime = now;
    this.playNoiseBurst(now, 0.16, 0.065, 'bandpass', 1800, 380, 2.4, pan, 0.22);
    this.playFmBell(1046.5 * randRange(0.95, 1.06), now + 0.02, 0.1, 0.025, 3.0, 0.5, pan, 0.35);
  }

  public playMeteorHit(pan: number = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    // Cinematic sub impact boom
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.38);
    sGain.gain.setValueAtTime(0.36, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(sGain);
    this.routeNode(sGain, pan * 0.4, 0.22);
    sub.start(now);
    sub.stop(now + 0.44);

    // Gritty FM rock crunch
    const crunch = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const cFilter = this.ctx.createBiquadFilter();
    const cGain = this.ctx.createGain();
    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(195, now);
    crunch.frequency.exponentialRampToValueAtTime(42, now + 0.26);
    mod.type = 'square';
    mod.frequency.setValueAtTime(67, now);
    modGain.gain.setValueAtTime(140, now);
    modGain.gain.exponentialRampToValueAtTime(10, now + 0.22);
    cFilter.type = 'lowpass';
    cFilter.frequency.setValueAtTime(1250, now);
    cFilter.frequency.exponentialRampToValueAtTime(160, now + 0.26);
    cGain.gain.setValueAtTime(0.24, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    mod.connect(modGain);
    modGain.connect(crunch.frequency);
    crunch.connect(cFilter);
    cFilter.connect(cGain);
    this.routeNode(cGain, pan, 0.28);
    crunch.start(now);
    mod.start(now);
    crunch.stop(now + 0.31);
    mod.stop(now + 0.31);

    // Shattered rock debris layers
    this.playNoiseBurst(now, 0.3, 0.24, 'bandpass', 1200, 210, 1.1, pan, 0.35);
    this.playNoiseBurst(now + 0.012, 0.16, 0.14, 'highpass', 2100, 820, 0.85, pan, 0.28);

    // Short tactile damage alert wobble
    const warn = this.ctx.createOscillator();
    const wGain = this.ctx.createGain();
    warn.type = 'square';
    warn.frequency.setValueAtTime(360, now + 0.02);
    warn.frequency.setValueAtTime(240, now + 0.085);
    wGain.gain.setValueAtTime(0.055, now + 0.02);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    warn.connect(wGain);
    this.routeNode(wGain, pan * 0.5, 0.2);
    warn.start(now + 0.02);
    warn.stop(now + 0.21);
  }

  public playBananaSlip(pan: number = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    // Classic playful slide-whistle with slight vibrato
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(1280, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(255, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.42);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.58);

    lfo.frequency.value = 18;
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    osc.connect(gain);
    this.routeNode(gain, pan, 0.3);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.64);
    lfo.stop(now + 0.64);

    // Rubbery cartoon boing pop
    this.playFmBell(587.33, now + 0.07, 0.24, 0.08, 1.5, 1.2, pan, 0.4);
    this.playFmBell(880, now + 0.19, 0.22, 0.06, 2.0, 0.9, -pan * 0.5, 0.4);
  }

  public playHeartPickup(isFull: boolean = false, pan: number = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const notes = isFull
      ? [783.99, 1046.5]
      : [523.25, 659.25, 783.99, 1046.5, 1318.51];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.052;
      const spread = isFull ? pan : (idx - 2) * 0.18;
      this.playFmBell(freq, t, 0.38, isFull ? 0.095 : 0.125, 2.0, 0.75, spread, 0.55);
      if (!isFull) {
        this.playFmBell(freq * 2, t + 0.01, 0.22, 0.032, 3.0, 0.4, -spread, 0.6);
      }
    });
  }

  public playSuperPickup(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    // Power-up rising energy sweep
    this.playNoiseBurst(now, 0.38, 0.12, 'bandpass', 380, 3200, 2.0, 0, 0.4);

    // Punchy sub bass drop
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(130, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.32);
    sGain.gain.setValueAtTime(0.28, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(sGain);
    this.routeNode(sGain, 0, 0.18);
    sub.start(now);
    sub.stop(now + 0.38);

    // Heroic wide stereo transformation fanfare
    const chord = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.044;
      const pan = (idx - 2.5) * 0.22;
      this.playFmBell(freq, t, 0.55, 0.11, 2.0, 1.3, pan, 0.58);

      const brass = this.ctx.createOscillator();
      const bFilt = this.ctx.createBiquadFilter();
      const bGain = this.ctx.createGain();
      brass.type = 'sawtooth';
      brass.frequency.setValueAtTime(freq, t);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(2800, t);
      bFilt.frequency.exponentialRampToValueAtTime(850, t + 0.42);
      bGain.gain.setValueAtTime(0.075, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      brass.connect(bFilt);
      bFilt.connect(bGain);
      this.routeNode(bGain, -pan * 0.6, 0.42);
      brass.start(t);
      brass.stop(t + 0.46);
    });
  }

  public playSuperCountdownTick(secondsLeft: number): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const freq = secondsLeft <= 1 ? 1046.5 : 783.99;
    this.playFmBell(freq, now, 0.14, 0.09, 3.0, 0.9, 0, 0.35);
  }

  public playSuperEnd(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.32);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    this.routeNode(gain, 0, 0.38);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playMeteorSmash(comboIndex: number = 1, pan: number = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    // Massive arcade explosion sub punch
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.34);
    sGain.gain.setValueAtTime(0.36, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(sGain);
    this.routeNode(sGain, pan * 0.35, 0.25);
    sub.start(now);
    sub.stop(now + 0.4);

    // Sawtooth shatter crunch
    const boom = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const bGain = this.ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(260, now);
    boom.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1350, now);
    lp.frequency.exponentialRampToValueAtTime(210, now + 0.26);
    bGain.gain.setValueAtTime(0.22, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    boom.connect(lp);
    lp.connect(bGain);
    this.routeNode(bGain, pan, 0.32);
    boom.start(now);
    boom.stop(now + 0.3);

    // Fiery blast roar + crisp metallic crystal shards
    this.playNoiseBurst(now, 0.3, 0.24, 'lowpass', 2800, 240, 0.85, pan, 0.38);
    this.playNoiseBurst(now + 0.01, 0.18, 0.14, 'highpass', 2400, 820, 1.0, pan, 0.32);

    // Pentatonic ascending combo chime with lush reverb!
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const note = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, comboIndex - 1))];
    this.playFmBell(note, now + 0.018, 0.34, 0.125, 2.0, 1.1, pan, 0.56);
    this.playFmBell(note * 1.5, now + 0.048, 0.26, 0.06, 2.0, 0.7, -pan * 0.5, 0.6);
  }

  public playApproachCue(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playFmBell(freq, now + i * 0.085, 0.45, 0.095, 2.0, 0.65, (i - 1) * 0.2, 0.62);
    });
  }

  public playSafeLanding(perfect: boolean, isNewBest: boolean = false): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    // Grounded rock thud + dust puff
    const thump = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(44, now + 0.2);
    tGain.gain.setValueAtTime(0.28, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thump.connect(tGain);
    this.routeNode(tGain, 0, 0.25);
    thump.start(now);
    thump.stop(now + 0.26);
    this.playNoiseBurst(now, 0.18, 0.12, 'lowpass', 950, 180, 1.0, 0, 0.22);

    // Commercial victory fanfare
    const notes = perfect
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      const t = now + 0.075 + idx * 0.068;
      this.playFmBell(freq, t, 0.62, 0.125, 2.0, 0.9, (idx - 2.5) * 0.16, 0.6);
    });

    if (isNewBest) {
      const harp = [1046.5, 1318.51, 1567.98, 2093.0, 2637.02];
      harp.forEach((freq, idx) => {
        const t = now + 0.48 + idx * 0.052;
        this.playFmBell(freq, t, 0.55, 0.085, 2.0, 0.5, (idx - 2) * 0.24, 0.72);
      });
    }
  }

  public playMissSplash(pan: number = 0): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    const plunge = this.ctx.createOscillator();
    const pGain = this.ctx.createGain();
    plunge.type = 'sine';
    plunge.frequency.setValueAtTime(320, now);
    plunge.frequency.exponentialRampToValueAtTime(84, now + 0.3);
    pGain.gain.setValueAtTime(0.22, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    plunge.connect(pGain);
    this.routeNode(pGain, pan, 0.36);
    plunge.start(now);
    plunge.stop(now + 0.36);

    this.playNoiseBurst(now, 0.36, 0.2, 'bandpass', 1500, 390, 0.85, pan, 0.44);
    this.playNoiseBurst(now + 0.04, 0.24, 0.1, 'highpass', 2000, 1100, 0.8, pan, 0.35);

    // Bubble plops
    [0.14, 0.24].forEach((offset, i) => {
      if (!this.ctx) return;
      const b = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      b.type = 'sine';
      b.frequency.setValueAtTime(240 + i * 90, now + offset);
      b.frequency.exponentialRampToValueAtTime(540 + i * 160, now + offset + 0.11);
      bg.gain.setValueAtTime(0.075, now + offset);
      bg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      b.connect(bg);
      this.routeNode(bg, pan + (i === 0 ? -0.15 : 0.15), 0.4);
      b.start(now + offset);
      b.stop(now + offset + 0.15);
    });
  }

  public playGameOver(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;

    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.155;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, t);
      filter.frequency.exponentialRampToValueAtTime(280, t + 0.42);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
      osc.connect(filter);
      filter.connect(gain);
      this.routeNode(gain, 0, 0.48);
      osc.start(t);
      osc.stop(t + 0.48);
    });

    const end = this.ctx.createOscillator();
    const eGain = this.ctx.createGain();
    end.type = 'sine';
    end.frequency.setValueAtTime(130.81, now + 0.46);
    end.frequency.exponentialRampToValueAtTime(60, now + 0.92);
    eGain.gain.setValueAtTime(0.18, now + 0.46);
    eGain.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
    end.connect(eGain);
    this.routeNode(eGain, 0, 0.45);
    end.start(now + 0.46);
    end.stop(now + 0.98);
  }

  public playAdminUnlock(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 987.77, 1318.51].forEach((freq, i) => {
      this.playFmBell(freq, now + i * 0.05, 0.34, 0.1, 2.0, 0.9, (i - 1.5) * 0.15, 0.55);
    });
  }

  public playAdminDeny(): void {
    if (this.muted || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    [220, 175].forEach((freq, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      this.routeNode(gain, 0, 0.15);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }
}

export const sound = new SoundManager();
