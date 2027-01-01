import {
  drawCloud,
  drawCorridorBorders,
  drawFallingObject,
  drawFloatingText,
  drawKoala,
  drawLandingGuideArrow,
  drawParticle,
  drawSkyBackground,
  drawValleyAndLandingRock,
  drawWindLines,
} from './drawSprites';
import { sound } from './sound';
import {
  Cloud,
  DIFFICULTIES,
  DifficultyConfig,
  DifficultyId,
  FallingObject,
  FloatingText,
  GameHudSnapshot,
  GameState,
  InputState,
  KoalaState,
  LandingRock,
  Particle,
  SUPER_DURATION_SECONDS,
  TOTAL_ALTITUDE_METERS,
} from './types';

const STORAGE_BEST_SCORES = 'koala_drop_best_scores_v2';
const STORAGE_DIFFICULTY = 'koala_drop_difficulty_v2';

const INITIAL_LIVES = 3;
const MAX_LIVES = 3;

// Final meters mapped smoothly into pixels so the rock glides in dramatically from below
const APPROACH_ALTITUDE_METERS = 38_000_000;
const APPROACH_PX = 1050;
const PX_PER_APPROACH_METER = APPROACH_PX / APPROACH_ALTITUDE_METERS;

export class KoalaGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: GameHudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp: number = 0;
  private time: number = 0;
  private width: number = 800;
  private height: number = 600;
  private corridorLeft: number = 0;
  private corridorRight: number = 800;
  private corridorWidth: number = 800;

  private state: GameState = 'TITLE_MENU';
  private difficultyId: DifficultyId = 'normal';
  private diffConfig: DifficultyConfig = DIFFICULTIES.normal;

  private lives: number = INITIAL_LIVES;
  private score: number = 0;
  private bestScores: Record<DifficultyId, number> = {
    easy: 0,
    normal: 0,
    hard: 0,
    impossible: 0,
  };
  private altitude: number = TOTAL_ALTITUDE_METERS;
  private elapsedSeconds: number = 0;
  private scrollDistance: number = 0;

  private dodgedCount: number = 0;
  private heartsCollected: number = 0;
  private bananaSlips: number = 0;
  private meteorHits: number = 0;
  private meteorsSmashed: number = 0;
  private superSmashCombo: number = 0;
  private lastSuperTickSecond: number = 0;
  private approachCuePlayed: boolean = false;
  private currentSpeedMultiplier: number = 1.0;
  private landingAccuracy: 'perfect' | 'safe' | null = null;
  private landingBonus: number = 0;
  private lifePulseKey: number = 0;
  private lastLifeDelta: number = 0;
  private eventScoreMultiplier: number = 1.0;
  private eventSpeedMultiplier: number = 1.0;
  private eventMeteorRate: number = 1.0;
  private eventHeartRate: number = 1.0;
  private eventSuperRate: number = 1.0;
  private eventRockWidthMultiplier: number = 1.0;
  private godMode: boolean = false;
  private sandboxUsedInRun: boolean = false;

  private hitstopTimer: number = 0;
  private shakeTimer: number = 0;
  private shakeStrength: number = 0;

  private spawnTimer: number = 0.7;
  private heartCooldown: number = 7.0;
  private superCooldown: number = 9.0;
  private nextObjectId: number = 1;
  private hudEmitTimer: number = 0;

  private koala: KoalaState;
  private rock: LandingRock;
  private objects: FallingObject[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private clouds: Cloud[] = [];

  private input: InputState = {
    left: false,
    right: false,
    pointerActive: false,
    pointerTargetX: null,
  };

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: GameHudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    this.loadPersistence();
    this.diffConfig = DIFFICULTIES[this.difficultyId];
    this.koala = this.createInitialKoala();
    this.rock = this.createInitialRock();
    this.resize(window.innerWidth, window.innerHeight);
    this.initClouds();
    this.emitHud(true);
  }

  private loadPersistence(): void {
    try {
      const savedDiff = localStorage.getItem(STORAGE_DIFFICULTY) as DifficultyId | null;
      if (savedDiff && savedDiff in DIFFICULTIES) {
        this.difficultyId = savedDiff;
      }
      const rawScores = localStorage.getItem(STORAGE_BEST_SCORES);
      if (rawScores) {
        const parsed = JSON.parse(rawScores) as Partial<Record<DifficultyId, number>>;
        for (const id of ['easy', 'normal', 'hard', 'impossible'] as DifficultyId[]) {
          const val = Number(parsed[id]);
          if (Number.isFinite(val) && val > 0) this.bestScores[id] = Math.floor(val);
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private savePersistence(): void {
    try {
      localStorage.setItem(STORAGE_DIFFICULTY, this.difficultyId);
      localStorage.setItem(STORAGE_BEST_SCORES, JSON.stringify(this.bestScores));
    } catch {
      // ignore storage errors
    }
  }

  private createInitialKoala(): KoalaState {
    return {
      x: this.width / 2,
      y: this.height * 0.3,
      vx: 0,
      tilt: 0,
      spinAngle: 0,
      spinVelocity: 0,
      spinTimer: 0,
      slipDriftDir: 1,
      invulnTimer: 0,
      meteorHitCooldown: 0,
      superTimer: 0,
      hurtTimer: 0,
      happyTimer: 0,
      earPhase: 0,
      landed: false,
      celebrationBounce: 0,
      landFlipProgress: 0,
    };
  }

  private getRockWidth(): number {
    const base = Math.max(
      this.diffConfig.rockMinWidth,
      Math.min(this.diffConfig.rockMaxWidth, this.corridorWidth * this.diffConfig.rockWidthRatio)
    );
    const scaled = base * this.eventRockWidthMultiplier;
    return Math.max(58, Math.min(this.corridorWidth * 0.72, scaled));
  }

  private createInitialRock(): LandingRock {
    const rw = this.getRockWidth();
    const maxMove = Math.max(0, (this.corridorWidth - rw) * this.diffConfig.rockMoveRangeRatio);
    return {
      x: this.width / 2,
      width: rw,
      height: Math.max(88, Math.min(116, rw * 0.65 + 24)),
      moveRange: maxMove,
      moveSpeed: this.diffConfig.rockMoveSpeed,
      movePhase: 0,
      targetOffset: 0,
    };
  }

  private initClouds(): void {
    this.clouds = [];
    for (let i = 0; i < 12; i++) {
      const layer = i % 3;
      this.clouds.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        width: layer === 0 ? 150 + Math.random() * 80 : layer === 1 ? 105 + Math.random() * 60 : 75 + Math.random() * 40,
        height: layer === 0 ? 64 + Math.random() * 24 : layer === 1 ? 48 + Math.random() * 18 : 34 + Math.random() * 14,
        speed: layer === 0 ? 0.18 : layer === 1 ? 0.36 : 0.62,
        layer,
        alpha: layer === 0 ? 0.52 : layer === 1 ? 0.78 : 0.45,
        seed: Math.random() * 100,
      });
    }
  }

  public resize(viewWidth: number, viewHeight: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, viewWidth);
    this.height = Math.max(420, viewHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.corridorWidth = Math.min(this.width, 760);
    this.corridorLeft = (this.width - this.corridorWidth) / 2;
    this.corridorRight = this.corridorLeft + this.corridorWidth;

    if (this.koala) {
      const margin = 36;
      this.koala.x = Math.max(this.corridorLeft + margin, Math.min(this.corridorRight - margin, this.koala.x));
      if (!this.koala.landed) {
        this.koala.y = this.getTargetKoalaY();
      }
    }
    if (this.rock) {
      this.rock.width = this.getRockWidth();
      this.rock.height = Math.max(88, Math.min(116, this.rock.width * 0.65 + 24));
      this.rock.moveRange = Math.max(0, (this.corridorWidth - this.rock.width) * this.diffConfig.rockMoveRangeRatio);
      this.rock.x = Math.max(
        this.corridorLeft + this.rock.width * 0.52,
        Math.min(this.corridorRight - this.rock.width * 0.52, this.rock.x || this.width / 2)
      );
    }
  }

  private getTargetKoalaY(): number {
    if (this.state === 'TITLE_MENU') {
      return this.height * 0.41;
    }
    return Math.min(this.height * 0.3, 210);
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.updateWind(false, 0);
    sound.music.stop();
  }

  public setEventMultipliers(
    scoreMult: number,
    speedMult: number,
    meteorRate: number = 1.0,
    heartRate: number = 1.0,
    superRate: number = 1.0,
    rockWidthMult: number = 1.0
  ): void {
    this.eventScoreMultiplier = Math.max(0.5, Math.min(3.0, Number(scoreMult) || 1.0));
    this.eventSpeedMultiplier = Math.max(0.7, Math.min(1.4, Number(speedMult) || 1.0));
    this.eventMeteorRate = Math.max(0.5, Math.min(1.8, Number(meteorRate) || 1.0));
    this.eventHeartRate = Math.max(0.5, Math.min(2.5, Number(heartRate) || 1.0));
    this.eventSuperRate = Math.max(0.5, Math.min(2.5, Number(superRate) || 1.0));
    this.eventRockWidthMultiplier = Math.max(0.7, Math.min(1.5, Number(rockWidthMult) || 1.0));
    if (this.rock) {
      this.rock.width = this.getRockWidth();
      this.rock.height = Math.max(88, Math.min(116, this.rock.width * 0.65 + 24));
      this.rock.moveRange = Math.max(0, (this.corridorWidth - this.rock.width) * this.diffConfig.rockMoveRangeRatio);
    }
  }

  public setCreatorGodMode(enabled: boolean): void {
    this.godMode = enabled;
    if (enabled && this.state === 'PLAYING') {
      this.sandboxUsedInRun = true;
    }
    this.emitHud(true);
  }

  public triggerCreatorSuper(): void {
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') return;
    this.sandboxUsedInRun = true;
    this.koala.superTimer = SUPER_DURATION_SECONDS;
    this.superSmashCombo = 0;
    this.lastSuperTickSecond = 0;
    this.koala.hurtTimer = 0;
    sound.playSuperPickup();
    this.addFloatingText(this.koala.x, this.koala.y - 44, '테스트: 슈퍼 코알라!', '#fef08a', '#991b1b', 1.2);
    this.emitHud(true);
  }

  public refillCreatorLives(): void {
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') return;
    this.sandboxUsedInRun = true;
    this.lives = MAX_LIVES;
    this.lastLifeDelta = 1;
    this.lifePulseKey++;
    sound.playHeartPickup(false, 0);
    this.addFloatingText(this.koala.x, this.koala.y - 42, '테스트: 목숨 3/3', '#ffe4e6', '#be123c', 1.15);
    this.emitHud(true);
  }

  public jumpToLandingZone(): void {
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') return;
    this.sandboxUsedInRun = true;
    this.altitude = APPROACH_ALTITUDE_METERS * 1.12;
    this.approachCuePlayed = false;
    this.objects = [];
    this.spawnTimer = 1.2;
    this.addFloatingText(this.koala.x, this.koala.y - 42, '착지 구간으로 점프!', '#bae6fd', '#0369a1', 1.15);
    this.emitHud(true);
  }

  public spawnCreatorObject(kind: FallingObject['kind']): void {
    if (this.state !== 'PLAYING' && this.state !== 'PAUSED') return;
    this.sandboxUsedInRun = true;
    this.spawnObject(kind, false);
    const created = this.objects[this.objects.length - 1];
    if (created) {
      created.x = Math.max(
        this.corridorLeft + 52,
        Math.min(this.corridorRight - 52, this.koala.x + (Math.random() - 0.5) * 80)
      );
      created.y = Math.min(this.height - 60, this.koala.y + 240);
    }
    this.emitHud(true);
  }

  private getPan(x: number): number {
    if (this.width <= 0) return 0;
    return Math.max(-0.85, Math.min(0.85, (x / this.width) * 2 - 1));
  }

  public setInput(partial: Partial<InputState>): void {
    this.input = { ...this.input, ...partial };
  }

  public setDifficulty(id: DifficultyId): void {
    sound.unlock();
    sound.playClick();
    this.difficultyId = id;
    this.diffConfig = DIFFICULTIES[id];
    this.savePersistence();
    this.rock = this.createInitialRock();
    sound.syncMusic(this.state, this.difficultyId, this.koala.superTimer > 0, this.currentSpeedMultiplier);
    this.emitHud(true);
  }

  public toggleMute(): boolean {
    sound.unlock();
    const muted = sound.toggleMute();
    this.emitHud(true);
    return muted;
  }

  public toggleBgmMute(): boolean {
    const bgmMuted = sound.toggleBgmMute();
    this.emitHud(true);
    return bgmMuted;
  }

  public startNewGame(overrideDifficulty?: DifficultyId): void {
    sound.unlock();
    sound.playStartGame();
    if (overrideDifficulty) {
      this.difficultyId = overrideDifficulty;
      this.diffConfig = DIFFICULTIES[overrideDifficulty];
      this.savePersistence();
    }

    this.lives = INITIAL_LIVES;
    this.score = 0;
    this.altitude = TOTAL_ALTITUDE_METERS;
    this.elapsedSeconds = 0;
    this.scrollDistance = 0;
    this.dodgedCount = 0;
    this.heartsCollected = 0;
    this.bananaSlips = 0;
    this.meteorHits = 0;
    this.meteorsSmashed = 0;
    this.superSmashCombo = 0;
    this.lastSuperTickSecond = 0;
    this.approachCuePlayed = false;
    this.currentSpeedMultiplier = 1.0;
    this.landingAccuracy = null;
    this.landingBonus = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.objects = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnTimer = 0.6;
    this.heartCooldown = 6.5 / this.eventHeartRate;
    this.superCooldown = 8.5 / this.eventSuperRate;
    this.sandboxUsedInRun = this.godMode;

    this.koala = this.createInitialKoala();
    this.koala.x = this.width / 2;
    this.koala.y = this.getTargetKoalaY();
    this.rock = this.createInitialRock();
    this.state = 'PLAYING';
    sound.syncMusic(this.state, this.difficultyId, false, 1.0);
    this.emitHud(true);
  }

  public togglePause(): void {
    sound.unlock();
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      sound.updateWind(false, 0);
      sound.playPause(true);
      sound.syncMusic(this.state, this.difficultyId, this.koala.superTimer > 0, this.currentSpeedMultiplier);
      this.emitHud(true);
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      sound.playPause(false);
      sound.syncMusic(this.state, this.difficultyId, this.koala.superTimer > 0, this.currentSpeedMultiplier);
      this.emitHud(true);
    }
  }

  public returnToTitle(): void {
    sound.unlock();
    sound.playClick();
    this.state = 'TITLE_MENU';
    this.altitude = TOTAL_ALTITUDE_METERS;
    this.objects = [];
    this.particles = [];
    this.floatingTexts = [];
    this.koala = this.createInitialKoala();
    this.rock = this.createInitialRock();
    sound.updateWind(false, 0);
    sound.syncMusic(this.state, this.difficultyId, false, 1.0);
    this.emitHud(true);
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.state === 'PAUSED') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateShake(dt);
      return;
    }

    this.updateShake(dt);

    if (this.state === 'TITLE_MENU') {
      this.updateTitleDemo(dt);
      return;
    }

    if (this.state === 'CLEAR') {
      this.updateClearCelebration(dt);
      return;
    }

    if (this.state === 'GAME_OVER') {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateClouds(dt, 0.25);
      sound.updateWind(false, 0);
      return;
    }

    // --- ACTIVE PLAYING LOOP (progressive acceleration scaled by difficulty!) ---
    const progress = Math.max(0, Math.min(1, 1 - this.altitude / TOTAL_ALTITUDE_METERS));
    const curvedProgress = Math.pow(progress, this.diffConfig.accelExponent);
    this.currentSpeedMultiplier =
      1 + (this.diffConfig.maxSpeedMultiplier - 1) * curvedProgress;

    const fallSpeed =
      this.diffConfig.baseFallSpeed * this.currentSpeedMultiplier * this.eventSpeedMultiplier;
    const dyPx = fallSpeed * dt;
    this.scrollDistance += dyPx;
    this.elapsedSeconds += dt;
    const altStep =
      this.diffConfig.altitudePerSecond *
      (0.85 + (this.currentSpeedMultiplier - 1) * 0.68) *
      this.eventSpeedMultiplier;
    this.altitude = Math.max(0, this.altitude - altStep * dt);

    // Steady altitude-based score scaled by difficulty, speed & live event multiplier
    const diffMult =
      this.difficultyId === 'impossible'
        ? 2.2
        : this.difficultyId === 'hard'
        ? 1.6
        : this.difficultyId === 'normal'
        ? 1.25
        : 1.0;
    this.score += dt * 45 * diffMult * this.currentSpeedMultiplier * this.eventScoreMultiplier;

    // Wind rush & adaptive BGM scaled by live falling speed (+ Super Koala fever track)
    const speedRatio = fallSpeed / 225;
    sound.updateWind(true, speedRatio, this.koala.superTimer > 0);
    sound.syncMusic(this.state, this.difficultyId, this.koala.superTimer > 0, this.currentSpeedMultiplier * this.eventSpeedMultiplier);

    // One-time hopeful chime when the landing rock enters approach range
    if (!this.approachCuePlayed && this.altitude <= APPROACH_ALTITUDE_METERS * 1.1) {
      this.approachCuePlayed = true;
      sound.playApproachCue();
    }

    this.updateClouds(dt, fallSpeed / 180);
    this.updateKoalaPhysics(dt, speedRatio);

    // Move landing rock on Normal / Hard / Impossible
    if (this.rock.moveRange > 0) {
      this.rock.movePhase += dt * this.rock.moveSpeed;
      this.rock.x = this.width / 2 + Math.sin(this.rock.movePhase) * this.rock.moveRange;
    } else {
      this.rock.x = this.width / 2;
    }

    // Stop spawning obstacles shortly before rock touchdown for a fair, clean landing
    if (this.altitude > APPROACH_ALTITUDE_METERS * 0.72) {
      this.updateSpawner(dt);
    }

    this.updateObjects(dt, fallSpeed);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Touchdown check
    const groundY = this.getGroundY();
    const koalaHeadBottomY = this.koala.y + 34;
    if (this.altitude <= 0 || koalaHeadBottomY >= groundY) {
      this.handleTouchdown(groundY);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private getGroundY(): number {
    const koalaTouchY = this.getTargetKoalaY() + 34;
    if (this.altitude > APPROACH_ALTITUDE_METERS) {
      return this.height + 600;
    }
    return koalaTouchY + this.altitude * PX_PER_APPROACH_METER;
  }

  private updateTitleDemo(dt: number): void {
    const demoSpeed = this.diffConfig.baseFallSpeed / 225;
    this.updateClouds(dt, 0.85 * demoSpeed);
    this.koala.earPhase += dt * (10 + demoSpeed * 4);
    this.koala.x = this.width / 2 + Math.sin(this.time * 0.9) * Math.min(90, this.corridorWidth * 0.14);
    this.koala.y = this.getTargetKoalaY() + Math.sin(this.time * 1.8) * 9;
    this.koala.tilt = Math.cos(this.time * 0.9) * -0.14;
    this.koala.spinAngle = 0;
    this.koala.landFlipProgress = 0;
    this.koala.landed = false;

    // Gentle floating decorative obstacles far to the sides in background
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.objects.length < 5) {
      this.spawnTimer = Math.max(0.85, 1.5 / demoSpeed);
      const side = Math.random() < 0.5 ? -1 : 1;
      const dist = 160 + Math.random() * Math.max(40, this.corridorWidth * 0.25);
      const x = Math.max(40, Math.min(this.width - 40, this.width / 2 + side * dist));
      const roll = Math.random();
      const kind =
        roll < 0.36 ? 'meteor' : roll < 0.68 ? 'banana' : roll < 0.86 ? 'heart' : 'superS';
      this.objects.push({
        id: this.nextObjectId++,
        kind,
        x,
        y: this.height + 60,
        vx: (Math.random() - 0.5) * 20,
        vy: (140 + Math.random() * 55) * demoSpeed,
        radius: kind === 'meteor' ? 24 : kind === 'banana' ? 21 : kind === 'superS' ? 22 : 18,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: kind === 'meteor' || kind === 'banana' ? (Math.random() - 0.5) * 2.5 : 0,
        phase: Math.random() * Math.PI * 2,
        hit: false,
        scale: 0.9,
      });
    }
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      o.y -= o.vy * dt;
      o.x += o.vx * dt;
      o.rotation += o.rotationSpeed * dt;
      if (o.y < -90) this.objects.splice(i, 1);
    }
  }

  private updateClearCelebration(dt: number): void {
    sound.updateWind(false, 0);
    this.koala.landFlipProgress = Math.min(1, this.koala.landFlipProgress + dt * 3.8);
    this.koala.spinAngle *= Math.pow(0.05, dt);
    this.koala.tilt *= Math.pow(0.05, dt);
    this.koala.celebrationBounce = -Math.abs(Math.sin(this.time * 5.2)) * 14;
    this.koala.earPhase += dt * 6;
    this.updateClouds(dt, 0.2);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  private updateKoalaPhysics(dt: number, speedRatio: number): void {
    const k = this.koala;
    k.earPhase += dt * (11 + speedRatio * 7);

    if (k.invulnTimer > 0) k.invulnTimer = Math.max(0, k.invulnTimer - dt);
    if (k.meteorHitCooldown > 0) k.meteorHitCooldown = Math.max(0, k.meteorHitCooldown - dt);
    if (k.superTimer > 0) {
      const prevSec = Math.ceil(k.superTimer);
      k.superTimer = Math.max(0, k.superTimer - dt);
      const nextSec = Math.ceil(k.superTimer);
      if (k.superTimer === 0) {
        this.superSmashCombo = 0;
        this.lastSuperTickSecond = 0;
        sound.playSuperEnd();
      } else if (nextSec <= 2 && nextSec < prevSec && nextSec !== this.lastSuperTickSecond) {
        this.lastSuperTickSecond = nextSec;
        sound.playSuperCountdownTick(nextSec);
      }
    }
    if (k.hurtTimer > 0) k.hurtTimer = Math.max(0, k.hurtTimer - dt);
    if (k.happyTimer > 0) k.happyTimer = Math.max(0, k.happyTimer - dt);

    // Strictly left / right steering
    let desiredDir = 0;
    if (this.input.left) desiredDir -= 1;
    if (this.input.right) desiredDir += 1;

    if (desiredDir === 0 && this.input.pointerActive && this.input.pointerTargetX !== null) {
      const diff = this.input.pointerTargetX - k.x;
      if (Math.abs(diff) > 8) {
        desiredDir = Math.max(-1, Math.min(1, diff / 68));
      }
    }

    const agilityBoost = 1 + (speedRatio - 1) * 0.22;
    const baseAccel = 2050 * agilityBoost;
    const maxSpeed = 410 * agilityBoost;

    if (k.spinTimer > 0) {
      // Slipping & spinning wildly after hitting a banana peel
      k.spinTimer = Math.max(0, k.spinTimer - dt);
      k.spinAngle += k.spinVelocity * dt;
      const wobble = Math.sin(this.time * 16) * 240 + k.slipDriftDir * 165;
      k.vx += (desiredDir * baseAccel * 0.45 + wobble) * dt;
      k.vx *= Math.pow(0.18, dt);
      k.vx = Math.max(-460, Math.min(460, k.vx));

      if (k.spinTimer < 0.35) {
        k.spinVelocity *= Math.pow(0.06, dt);
      }
      if (k.spinTimer === 0) {
        k.spinAngle = k.spinAngle % (Math.PI * 2);
        if (k.spinAngle > Math.PI) k.spinAngle -= Math.PI * 2;
        if (k.spinAngle < -Math.PI) k.spinAngle += Math.PI * 2;
      }
    } else {
      if (desiredDir !== 0) {
        k.vx += desiredDir * baseAccel * dt;
      } else {
        k.vx *= Math.pow(0.0012, dt);
      }
      k.vx = Math.max(-maxSpeed, Math.min(maxSpeed, k.vx));
      k.spinAngle *= Math.pow(0.002, dt);
    }

    k.x += k.vx * dt;
    k.y = this.getTargetKoalaY();

    const targetTilt = (-k.vx / maxSpeed) * 0.34;
    k.tilt += (targetTilt - k.tilt) * Math.min(1, dt * 12);

    const margin = 34;
    const minX = this.corridorLeft + margin;
    const maxX = this.corridorRight - margin;
    if (k.x < minX) {
      k.x = minX;
      if (k.spinTimer > 0) {
        k.slipDriftDir = 1;
        k.vx = Math.abs(k.vx) * 0.55;
      } else {
        k.vx = 0;
      }
    } else if (k.x > maxX) {
      k.x = maxX;
      if (k.spinTimer > 0) {
        k.slipDriftDir = -1;
        k.vx = -Math.abs(k.vx) * 0.55;
      } else {
        k.vx = 0;
      }
    }
  }

  private updateSpawner(dt: number): void {
    this.spawnTimer -= dt;
    this.heartCooldown -= dt;
    this.superCooldown -= dt;

    if (this.spawnTimer > 0) return;

    const cfg = this.diffConfig;
    // Slightly tighten spawn interval gently as progressive speed accelerates
    const speedFactor = 1 / Math.sqrt(Math.max(1, this.currentSpeedMultiplier));
    const nextInterval =
      (cfg.spawnIntervalMin + Math.random() * (cfg.spawnIntervalMax - cfg.spawnIntervalMin)) *
      speedFactor;
    this.spawnTimer = Math.max(0.2, nextInterval);

    // Spawn floating Super S item (슈퍼 코알라!) periodically
    if (
      this.superCooldown <= 0 &&
      this.koala.superTimer <= 0 &&
      Math.random() < Math.min(0.85, 0.36 * this.eventSuperRate)
    ) {
      this.superCooldown = (11.5 + Math.random() * 4.5) / this.eventSuperRate;
      this.spawnObject('superS');
      return;
    }

    // Rare heart spawn (slightly more generous when low on lives)
    const needsHeartBoost = this.lives <= 2 ? 0.78 : 1.15;
    const baseHeartChance = this.lives < MAX_LIVES ? 0.38 : 0.1;
    const shouldSpawnHeart =
      this.heartCooldown <= 0 &&
      Math.random() < Math.min(0.85, baseHeartChance * this.eventHeartRate);

    if (shouldSpawnHeart) {
      this.heartCooldown = ((9.0 + Math.random() * 4.0) * needsHeartBoost) / this.eventHeartRate;
      this.spawnObject('heart');
      return;
    }

    const effectiveMeteorChance = Math.max(
      0.28,
      Math.min(0.92, cfg.meteorChance * this.eventMeteorRate)
    );
    const kind = Math.random() < effectiveMeteorChance ? 'meteor' : 'banana';
    this.spawnObject(kind);

    // Occasional companion hazard spaced cleanly across the lane
    const effectiveCompanionChance = Math.min(
      0.75,
      cfg.extraCompanionChance * Math.sqrt(this.eventMeteorRate)
    );
    if (effectiveCompanionChance > 0 && Math.random() < effectiveCompanionChance) {
      const otherKind = Math.random() < Math.min(0.9, 0.68 * this.eventMeteorRate) ? 'meteor' : 'banana';
      this.spawnObject(otherKind, true);
    }
  }

  private spawnObject(kind: FallingObject['kind'], spreadAwayFromLast: boolean = false): void {
    const margin = 44;
    const span = Math.max(120, this.corridorWidth - margin * 2);
    let x = this.corridorLeft + margin + Math.random() * span;

    if (this.objects.length > 0) {
      const last = this.objects[this.objects.length - 1];
      let tries = 0;
      while (Math.abs(x - last.x) < (spreadAwayFromLast ? 130 : 80) && tries < 6) {
        x = this.corridorLeft + margin + Math.random() * span;
        tries++;
      }
    }

    if (Math.random() < 0.3 && !spreadAwayFromLast) {
      const offset = (Math.random() - 0.5) * 180;
      x = Math.max(
        this.corridorLeft + margin,
        Math.min(this.corridorRight - margin, this.koala.x + offset)
      );
    }

    const baseUpSpeed =
      kind === 'meteor'
        ? 90 + Math.random() * 60 * this.diffConfig.meteorDriftScale
        : kind === 'banana'
        ? 28 + Math.random() * 34
        : 10 + Math.random() * 20;

    const radius =
      kind === 'meteor'
        ? 23 + Math.random() * 6
        : kind === 'banana'
        ? 21
        : kind === 'superS'
        ? 23
        : 19;

    const vx =
      kind === 'meteor'
        ? (Math.random() - 0.5) * 48 * this.diffConfig.meteorDriftScale
        : kind === 'banana'
        ? (Math.random() - 0.5) * 54
        : 0;

    this.objects.push({
      id: this.nextObjectId++,
      kind,
      x,
      y: this.height + 55,
      vx,
      vy: baseUpSpeed,
      radius,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed:
        kind === 'meteor'
          ? (Math.random() - 0.5) * 4.0
          : kind === 'banana'
          ? (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 2.4)
          : 0,
      phase: Math.random() * Math.PI * 2,
      hit: false,
      scale: 1,
    });
  }

  private updateObjects(dt: number, fallSpeed: number): void {
    const k = this.koala;
    const koalaHitRadius = 21;

    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      o.y -= (fallSpeed + o.vy) * dt;
      o.x += o.vx * dt;
      o.rotation += o.rotationSpeed * dt;

      if (o.kind === 'heart' || o.kind === 'superS') {
        o.x += Math.sin(this.time * 2.8 + o.phase) * 38 * dt;
      }

      if (o.x < this.corridorLeft + 26) {
        o.x = this.corridorLeft + 26;
        o.vx = Math.abs(o.vx);
      } else if (o.x > this.corridorRight - 26) {
        o.x = this.corridorRight - 26;
        o.vx = -Math.abs(o.vx);
      }

      if (o.kind === 'meteor' && Math.random() < 0.35) {
        this.particles.push({
          x: o.x + (Math.random() - 0.5) * o.radius * 0.7,
          y: o.y + o.radius * 0.9,
          vx: (Math.random() - 0.5) * 30,
          vy: 50 + Math.random() * 60,
          size: 4 + Math.random() * 5,
          color: Math.random() < 0.5 ? '#fb923c' : '#64748b',
          alpha: 0.72,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          gravity: -20,
          rotation: 0,
          rotationSpeed: 0,
          shape: 'smoke',
        });
      }

      if (!o.hit) {
        const dx = o.x - k.x;
        const dy = o.y - (k.y + 4);
        const dist = Math.hypot(dx, dy);
        // Super Koala golden aura matches its slightly wider smash contact radius
        const hitDist =
          o.kind === 'heart' || o.kind === 'superS'
            ? koalaHitRadius + o.radius + 11
            : o.kind === 'meteor' && k.superTimer > 0
            ? koalaHitRadius + o.radius + 18
            : koalaHitRadius + o.radius * 0.76;

        if (dist <= hitDist) {
          if (o.kind === 'meteor') {
            if (k.superTimer > 0) {
              o.hit = true;
              this.smashMeteor(o, false);
              this.objects.splice(i, 1);
              continue;
            }
            // While slipping on a banana, meteors ALWAYS damage lives (only a tiny cooldown prevents single-frame double hits)!
            const canHitMeteor =
              k.spinTimer > 0 ? k.meteorHitCooldown <= 0 : k.invulnTimer <= 0;
            if (canHitMeteor) {
              o.hit = true;
              this.handleMeteorHit(o);
              this.objects.splice(i, 1);
              continue;
            }
          } else if (o.kind === 'banana') {
            o.hit = true;
            this.handleBananaSlip(o);
            this.objects.splice(i, 1);
            continue;
          } else if (o.kind === 'heart') {
            o.hit = true;
            this.handleHeartPickup(o);
            this.objects.splice(i, 1);
            continue;
          } else if (o.kind === 'superS') {
            o.hit = true;
            this.handleSuperPickup(o);
            this.objects.splice(i, 1);
            continue;
          }
        }
      }

      if (o.y < -80) {
        if (!o.hit && (o.kind === 'meteor' || o.kind === 'banana')) {
          this.dodgedCount++;
          this.score += Math.round((o.kind === 'meteor' ? 30 : 20) * this.eventScoreMultiplier);
          if (o.kind === 'meteor' && Math.abs(o.x - k.x) < 120) {
            sound.playDodgeWhoosh(this.getPan(o.x));
          }
        }
        this.objects.splice(i, 1);
      }
    }
  }

  private handleSuperPickup(obj: FallingObject): void {
    this.koala.superTimer = SUPER_DURATION_SECONDS;
    this.superSmashCombo = 0;
    this.lastSuperTickSecond = 0;
    this.koala.hurtTimer = 0;
    this.koala.happyTimer = 0;
    this.shakeTimer = 0.25;
    this.shakeStrength = 7;

    sound.playSuperPickup();

    // Expanding golden shockwave ring around koala
    this.particles.push({
      x: obj.x,
      y: obj.y,
      vx: 0,
      vy: 0,
      size: 68,
      color: '#fde047',
      alpha: 0.95,
      life: 0.45,
      maxLife: 0.45,
      gravity: 0,
      rotation: 0,
      rotationSpeed: 0,
      shape: 'ring',
    });

    for (let i = 0; i < 20; i++) {
      const ang = (Math.PI * 2 * i) / 20;
      const spd = 120 + Math.random() * 200;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 6 + Math.random() * 4,
        color: i % 2 === 0 ? '#fde047' : '#ef4444',
        alpha: 1,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        gravity: 60,
        rotation: ang,
        rotationSpeed: (Math.random() - 0.5) * 10,
        shape: 'star',
      });
    }

    this.addFloatingText(this.koala.x, this.koala.y - 44, '슈퍼 코알라! 7초', '#fef08a', '#991b1b', 1.32);

    this.emitHud(true);
  }

  private smashMeteor(obj: FallingObject, silentBatch: boolean): void {
    this.meteorsSmashed++;
    this.superSmashCombo++;
    const smashPts = Math.round(100 * this.eventScoreMultiplier);
    this.score += smashPts;
    this.hitstopTimer = 0.032;
    this.shakeTimer = 0.24;
    this.shakeStrength = 9;

    if (!silentBatch) {
      sound.playMeteorSmash(this.superSmashCombo, this.getPan(obj.x));
    }

    // Inner bright flash ring + outer fiery shockwave ring
    this.particles.push({
      x: obj.x,
      y: obj.y,
      vx: 0,
      vy: 0,
      size: 28,
      color: '#fef08a',
      alpha: 0.98,
      life: 0.26,
      maxLife: 0.26,
      gravity: 0,
      rotation: 0,
      rotationSpeed: 0,
      shape: 'ring',
    });
    this.particles.push({
      x: obj.x,
      y: obj.y,
      vx: 0,
      vy: 0,
      size: 46,
      color: '#f97316',
      alpha: 0.88,
      life: 0.38,
      maxLife: 0.38,
      gravity: 0,
      rotation: 0,
      rotationSpeed: 0,
      shape: 'ring',
    });

    // Core fiery blast fireballs
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const spd = 45 + Math.random() * 145;
      this.particles.push({
        x: obj.x + Math.cos(ang) * 6,
        y: obj.y + Math.sin(ang) * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 10 + Math.random() * 9,
        color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fde047' : '#fb923c',
        alpha: 0.95,
        life: 0.28 + Math.random() * 0.18,
        maxLife: 0.46,
        gravity: -40,
        rotation: 0,
        rotationSpeed: 0,
        shape: 'circle',
      });
    }

    // Volcanic dark rock shards blasting outward
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.35;
      const spd = 115 + Math.random() * 240;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 5 + Math.random() * 6,
        color: i % 2 === 0 ? '#44403c' : '#78716c',
        alpha: 1,
        life: 0.48 + Math.random() * 0.3,
        maxLife: 0.78,
        gravity: 290,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 14,
        shape: 'confetti',
      });
    }

    // Rising blast smoke clouds
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 75;
      this.particles.push({
        x: obj.x + (Math.random() - 0.5) * 16,
        y: obj.y + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 11 + Math.random() * 10,
        color: i % 2 === 0 ? '#64748b' : '#475569',
        alpha: 0.72,
        life: 0.52 + Math.random() * 0.32,
        maxLife: 0.84,
        gravity: -35,
        rotation: 0,
        rotationSpeed: 0,
        shape: 'smoke',
      });
    }

    // Golden heroic sparks
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 150 + Math.random() * 230;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 5 + Math.random() * 4,
        color: i % 2 === 0 ? '#fef08a' : '#f97316',
        alpha: 1,
        life: 0.36 + Math.random() * 0.22,
        maxLife: 0.58,
        gravity: 120,
        rotation: ang,
        rotationSpeed: 0,
        shape: i % 2 === 0 ? 'spark' : 'star',
      });
    }

    this.addFloatingText(obj.x, obj.y - 12, '폭발! +100', '#fef08a', '#9a3412', 1.08);
  }

  private handleMeteorHit(obj: FallingObject): void {
    if (this.godMode) {
      sound.playMeteorSmash(1, this.getPan(obj.x));
      this.shakeTimer = 0.12;
      this.shakeStrength = 4;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: 0,
        vy: 0,
        size: 32,
        color: '#34d399',
        alpha: 0.9,
        life: 0.28,
        maxLife: 0.28,
        gravity: 0,
        rotation: 0,
        rotationSpeed: 0,
        shape: 'ring',
      });
      this.addFloatingText(this.koala.x, this.koala.y - 38, '무적 방어!', '#a7f3d0', '#065f46', 1.1);
      return;
    }
    this.lives = Math.max(0, this.lives - 1);
    this.meteorHits++;
    this.lastLifeDelta = -1;
    this.lifePulseKey++;

    // Keep spinTimer running if hit while slipping on a banana!
    const wasSpinning = this.koala.spinTimer > 0;
    this.koala.meteorHitCooldown = 0.35;
    this.koala.invulnTimer = wasSpinning ? 0.35 : 1.35;
    this.koala.hurtTimer = 0.7;
    this.hitstopTimer = 0.06;
    this.shakeTimer = 0.34;
    this.shakeStrength = 11;

    sound.playMeteorHit(this.getPan(obj.x));

    this.particles.push({
      x: obj.x,
      y: obj.y,
      vx: 0,
      vy: 0,
      size: 28,
      color: '#fb923c',
      alpha: 0.9,
      life: 0.35,
      maxLife: 0.35,
      gravity: 0,
      rotation: 0,
      rotationSpeed: 0,
      shape: 'ring',
    });
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
      const spd = 90 + Math.random() * 210;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 6,
        color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#f97316' : '#57534e',
        alpha: 1,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        gravity: 220,
        rotation: ang,
        rotationSpeed: (Math.random() - 0.5) * 8,
        shape: i % 2 === 0 ? 'spark' : 'circle',
      });
    }

    this.addFloatingText(
      this.koala.x,
      this.koala.y - 38,
      wasSpinning ? '미끄러지다 충돌! -1' : '운석! -1',
      '#fecaca',
      '#991b1b',
      1.15
    );

    if (this.lives <= 0) {
      this.triggerGameOver();
    } else {
      this.emitHud(true);
    }
  }

  private handleBananaSlip(obj: FallingObject): void {
    if (this.godMode) {
      sound.playClick();
      this.addFloatingText(this.koala.x, this.koala.y - 38, '무적 방어!', '#a7f3d0', '#065f46', 1.05);
      return;
    }
    this.bananaSlips++;
    const dir = obj.x <= this.koala.x ? 1 : -1;
    // Slipping on a banana clears invulnerability so hitting a meteor while sliding still deducts a life
    this.koala.invulnTimer = 0;
    this.koala.spinTimer = 1.45;
    this.koala.spinVelocity = dir * 16.5;
    this.koala.slipDriftDir = dir;
    this.koala.vx = dir * 290;
    this.shakeTimer = 0.14;
    this.shakeStrength = 4;

    sound.playBananaSlip(this.getPan(obj.x));

    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 5 + Math.random() * 4,
        color: i % 2 === 0 ? '#facc15' : '#fef08a',
        alpha: 1,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        gravity: 160,
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 10,
        shape: 'star',
      });
    }

    this.addFloatingText(this.koala.x, this.koala.y - 38, '미끄러짐!', '#fef08a', '#854d0e', 1.1);
    this.emitHud(true);
  }

  private handleHeartPickup(obj: FallingObject): void {
    this.heartsCollected++;
    this.koala.happyTimer = 0.85;
    const isFull = this.lives >= MAX_LIVES;
    sound.playHeartPickup(isFull, this.getPan(obj.x));

    if (!isFull) {
      this.lives++;
      this.lastLifeDelta = 1;
      this.lifePulseKey++;
      this.addFloatingText(this.koala.x, this.koala.y - 38, '목숨 +1!', '#ffe4e6', '#be123c', 1.18);
    } else {
      // Strictly capped at 3 lives: collecting a heart while full does not add lives
      this.addFloatingText(this.koala.x, this.koala.y - 38, '목숨 가득! (3/3)', '#ffe4e6', '#9f1239', 1.04);
    }

    this.particles.push({
      x: obj.x,
      y: obj.y,
      vx: 0,
      vy: 0,
      size: 20,
      color: '#fb7185',
      alpha: 0.9,
      life: 0.35,
      maxLife: 0.35,
      gravity: 0,
      rotation: 0,
      rotationSpeed: 0,
      shape: 'ring',
    });
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14;
      const spd = 65 + Math.random() * 145;
      this.particles.push({
        x: obj.x,
        y: obj.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 5 + Math.random() * 4,
        color: i % 2 === 0 ? '#fb7185' : '#fef08a',
        alpha: 1,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        gravity: 90,
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 6,
        shape: 'star',
      });
    }

    this.emitHud(true);
  }

  private handleTouchdown(groundY: number): void {
    const k = this.koala;
    const distFromRockCenter = Math.abs(k.x - this.rock.x);
    const landingHalfWidth = this.rock.width * 0.5;

    if (distFromRockCenter <= landingHalfWidth) {
      const isPerfect = distFromRockCenter <= this.rock.width * 0.22;
      this.landingAccuracy = isPerfect ? 'perfect' : 'safe';
      const diffBonus =
        this.difficultyId === 'impossible'
          ? 2000
          : this.difficultyId === 'hard'
          ? 1200
          : this.difficultyId === 'normal'
          ? 700
          : 400;
      this.landingBonus = Math.round(
        ((isPerfect ? 800 : 400) + this.lives * 200 + diffBonus) * this.eventScoreMultiplier
      );
      this.score += this.landingBonus;

      const isNewBest = this.score > this.bestScores[this.difficultyId];
      if (isNewBest) {
        this.bestScores[this.difficultyId] = Math.floor(this.score);
        this.savePersistence();
      }

      k.landed = true;
      k.y = groundY - 30;
      k.vx = 0;
      k.spinTimer = 0;
      k.happyTimer = 99;
      this.altitude = 0;
      this.state = 'CLEAR';
      this.objects = [];

      sound.syncMusic(this.state, this.difficultyId, false, this.currentSpeedMultiplier);
      sound.playSafeLanding(isPerfect, isNewBest);

      const colors = ['#f97316', '#facc15', '#4ade80', '#38bdf8', '#fb7185', '#ffffff'];
      for (let i = 0; i < 48; i++) {
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const spd = 140 + Math.random() * 290;
        this.particles.push({
          x: k.x + (Math.random() - 0.5) * 32,
          y: groundY - 4,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 6 + Math.random() * 5,
          color: colors[i % colors.length],
          alpha: 1,
          life: 1.2 + Math.random() * 0.8,
          maxLife: 2.0,
          gravity: 280,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 12,
          shape: i % 4 === 0 ? 'leaf' : 'confetti',
        });
      }

      this.addFloatingText(
        k.x,
        groundY - 76,
        isPerfect ? `완벽한 착지! +${this.landingBonus.toLocaleString()}` : `안전 착지! +${this.landingBonus.toLocaleString()}`,
        '#fef08a',
        '#9a3412',
        1.22
      );

      this.emitHud(true);
    } else {
      // Missed rock: gentle water splash bounce back up to line up and land again
      sound.playMissSplash(this.getPan(k.x));
      this.shakeTimer = 0.25;
      this.shakeStrength = 7;

      const splashY = groundY + 46;
      const splashA =
        this.difficultyId === 'impossible'
          ? '#fef08a'
          : this.difficultyId === 'hard'
          ? '#ecfeff'
          : '#e0f2fe';
      const splashB =
        this.difficultyId === 'impossible'
          ? '#f97316'
          : this.difficultyId === 'hard'
          ? '#22d3ee'
          : '#38bdf8';
      for (let i = 0; i < 20; i++) {
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const spd = 110 + Math.random() * 200;
        this.particles.push({
          x: k.x + (Math.random() - 0.5) * 28,
          y: splashY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 4 + Math.random() * 6,
          color: i % 2 === 0 ? splashA : splashB,
          alpha: 0.9,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1.0,
          gravity: 340,
          rotation: 0,
          rotationSpeed: 0,
          shape: 'circle',
        });
      }

      this.altitude = APPROACH_ALTITUDE_METERS * 1.15;
      this.approachCuePlayed = false;
      k.invulnTimer = 0.8;
      k.spinTimer = 0;
      k.vx = (this.rock.x - k.x) * 0.65;
      this.objects = [];
      this.spawnTimer = 1.1;
      this.addFloatingText(
        k.x,
        this.koala.y + 42,
        '바위 위로 착지하세요!',
        '#e0f2fe',
        '#0369a1',
        1.12
      );
      this.emitHud(true);
    }
  }

  private triggerGameOver(): void {
    this.state = 'GAME_OVER';
    if (this.score > this.bestScores[this.difficultyId]) {
      this.bestScores[this.difficultyId] = Math.floor(this.score);
      this.savePersistence();
    }
    sound.updateWind(false, 0);
    sound.syncMusic(this.state, this.difficultyId, false, this.currentSpeedMultiplier);
    sound.playGameOver();
    this.emitHud(true);
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    strokeColor: string,
    scale: number = 1
  ): void {
    const safeX = Math.max(100, Math.min(this.width - 100, x));
    this.floatingTexts.push({
      x: safeX,
      y,
      vy: -56,
      text,
      color,
      strokeColor,
      life: 1.15,
      maxLife: 1.15,
      scale,
    });
  }

  private updateClouds(dt: number, speedMult: number): void {
    for (const c of this.clouds) {
      c.y -= (65 + c.speed * 135) * speedMult * dt;
      c.x += Math.sin(this.time * 0.4 + c.seed) * 6 * dt;
      if (c.y < -120) {
        c.y = this.height + 90 + Math.random() * 80;
        c.x = Math.random() * this.width;
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotationSpeed * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.28, dt);
    }
  }

  private updateShake(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTimer > 0) {
      const mag = this.shakeStrength * (this.shakeTimer / 0.34);
      const ox = (Math.random() - 0.5) * 2 * mag;
      const oy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(ox, oy);
    }

    const altRatio =
      this.state === 'TITLE_MENU'
        ? this.difficultyId === 'easy'
          ? 0.52
          : this.difficultyId === 'normal'
          ? 0.42
          : this.difficultyId === 'hard'
          ? 0.72
          : 0.66
        : this.state === 'CLEAR'
        ? 0
        : Math.max(0, Math.min(1, this.altitude / TOTAL_ALTITUDE_METERS));

    drawSkyBackground(ctx, this.width, this.height, altRatio, this.time, this.difficultyId);

    for (const c of this.clouds) {
      if (c.layer === 0) drawCloud(ctx, c, altRatio, this.difficultyId);
    }

    drawCorridorBorders(
      ctx,
      this.width,
      this.height,
      this.corridorLeft,
      this.corridorRight,
      this.scrollDistance,
      altRatio,
      this.difficultyId
    );

    if (this.state === 'PLAYING' || this.state === 'TITLE_MENU') {
      const liveSpeed =
        this.state === 'TITLE_MENU'
          ? this.diffConfig.baseFallSpeed * 0.72
          : this.diffConfig.baseFallSpeed * this.currentSpeedMultiplier;
      const speedRatio = liveSpeed / 225;
      drawWindLines(
        ctx,
        this.width,
        this.height,
        speedRatio,
        this.time,
        this.corridorLeft,
        this.corridorRight,
        this.difficultyId
      );
    }

    for (const c of this.clouds) {
      if (c.layer === 1) drawCloud(ctx, c, altRatio, this.difficultyId);
    }

    const groundY = this.getGroundY();
    if (this.state === 'CLEAR') {
      drawValleyAndLandingRock(
        ctx,
        this.width,
        this.height,
        this.koala.y + 30,
        this.rock,
        this.time,
        this.difficultyId
      );
    } else if (this.state !== 'TITLE_MENU' && groundY < this.height + 240) {
      drawValleyAndLandingRock(
        ctx,
        this.width,
        this.height,
        groundY,
        this.rock,
        this.time,
        this.difficultyId
      );
    }

    for (const o of this.objects) {
      drawFallingObject(ctx, o, this.time);
    }

    if (this.state === 'PLAYING' && this.altitude < APPROACH_ALTITUDE_METERS * 1.35 && groundY > this.height - 40) {
      const alpha = Math.min(1, (APPROACH_ALTITUDE_METERS * 1.35 - this.altitude) / (APPROACH_ALTITUDE_METERS * 0.45));
      drawLandingGuideArrow(ctx, this.rock.x, this.height, this.time, alpha, this.difficultyId);
    }

    const koalaScale = this.state === 'TITLE_MENU' ? 1.15 : 1.0;
    drawKoala(ctx, this.koala, this.time, koalaScale);

    for (const c of this.clouds) {
      if (c.layer === 2) drawCloud(ctx, c, altRatio, this.difficultyId);
    }

    for (const p of this.particles) {
      drawParticle(ctx, p);
    }

    for (const ft of this.floatingTexts) {
      drawFloatingText(ctx, ft);
    }

    ctx.restore();
  }

  private emitHud(force: boolean): void {
    if (!force && this.state === 'TITLE_MENU') return;
    this.onHudUpdate({
      state: this.state,
      difficulty: this.difficultyId,
      lives: this.lives,
      maxLives: MAX_LIVES,
      score: Math.floor(this.score),
      bestScore: this.bestScores[this.difficultyId],
      altitude: Math.max(0, Math.round(this.altitude)),
      totalAltitude: TOTAL_ALTITUDE_METERS,
      speedMultiplier: this.currentSpeedMultiplier,
      superTimeRemaining: Math.max(0, this.koala.superTimer),
      meteorsSmashed: this.meteorsSmashed,
      elapsedSeconds: this.elapsedSeconds,
      dodgedCount: this.dodgedCount,
      heartsCollected: this.heartsCollected,
      bananaSlips: this.bananaSlips,
      meteorHits: this.meteorHits,
      landingAccuracy: this.landingAccuracy,
      landingBonus: this.landingBonus,
      isSpinning: this.koala.spinTimer > 0,
      muted: sound.isMuted(),
      bgmMuted: sound.isBgmMuted(),
      lifePulseKey: this.lifePulseKey,
      lastLifeDelta: this.lastLifeDelta,
      godMode: this.godMode,
      sandboxUsed: this.sandboxUsedInRun,
    });
  }
}
