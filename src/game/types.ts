export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'CLEAR' | 'GAME_OVER';

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'impossible';

export type ItemKind = 'meteor' | 'banana' | 'heart' | 'superS';

export type KoalaExpression = 'determined' | 'hurt' | 'dizzy' | 'happy' | 'super';

export const TOTAL_ALTITUDE_METERS = 523_000_000;
export const SUPER_DURATION_SECONDS = 7.0;

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  speedLabel: string;
  baseFallSpeed: number; // starting visual scroll speed (px/s)
  maxSpeedMultiplier: number; // progressive acceleration peak multiplier at 0m
  accelExponent: number; // curve steepness (lower = ramps faster)
  altitudePerSecond: number; // base meters descended per second
  spawnIntervalMin: number;
  spawnIntervalMax: number;
  meteorChance: number;
  rockWidthRatio: number;
  rockMinWidth: number;
  rockMaxWidth: number;
  rockMoveRangeRatio: number;
  rockMoveSpeed: number;
  extraCompanionChance: number;
  meteorDriftScale: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: '하',
    speedLabel: '완만 가속',
    baseFallSpeed: 210,
    maxSpeedMultiplier: 1.45,
    accelExponent: 1.25,
    altitudePerSecond: 5_800_000,
    spawnIntervalMin: 0.62,
    spawnIntervalMax: 0.96,
    meteorChance: 0.65,
    rockWidthRatio: 0.36,
    rockMinWidth: 184,
    rockMaxWidth: 252,
    rockMoveRangeRatio: 0,
    rockMoveSpeed: 0,
    extraCompanionChance: 0.08,
    meteorDriftScale: 0.75,
  },
  normal: {
    id: 'normal',
    label: '중',
    speedLabel: '중간 가속',
    baseFallSpeed: 280,
    maxSpeedMultiplier: 1.65,
    accelExponent: 1.15,
    altitudePerSecond: 6_800_000,
    spawnIntervalMin: 0.48,
    spawnIntervalMax: 0.78,
    meteorChance: 0.7,
    rockWidthRatio: 0.27,
    rockMinWidth: 140,
    rockMaxWidth: 196,
    rockMoveRangeRatio: 0.22,
    rockMoveSpeed: 0.65,
    extraCompanionChance: 0.18,
    meteorDriftScale: 1.0,
  },
  hard: {
    id: 'hard',
    label: '상',
    speedLabel: '강한 가속',
    baseFallSpeed: 360,
    maxSpeedMultiplier: 1.9,
    accelExponent: 1.05,
    altitudePerSecond: 7_900_000,
    spawnIntervalMin: 0.36,
    spawnIntervalMax: 0.6,
    meteorChance: 0.74,
    rockWidthRatio: 0.19,
    rockMinWidth: 102,
    rockMaxWidth: 144,
    rockMoveRangeRatio: 0.3,
    rockMoveSpeed: 1.05,
    extraCompanionChance: 0.28,
    meteorDriftScale: 1.35,
  },
  impossible: {
    id: 'impossible',
    label: '임파서블',
    speedLabel: '초고속 가속',
    baseFallSpeed: 455,
    maxSpeedMultiplier: 2.2,
    accelExponent: 0.92,
    altitudePerSecond: 9_200_000,
    spawnIntervalMin: 0.25,
    spawnIntervalMax: 0.43,
    meteorChance: 0.78,
    rockWidthRatio: 0.13,
    rockMinWidth: 74,
    rockMaxWidth: 106,
    rockMoveRangeRatio: 0.36,
    rockMoveSpeed: 1.55,
    extraCompanionChance: 0.38,
    meteorDriftScale: 1.7,
  },
};

export const DIFFICULTY_LIST: DifficultyConfig[] = [
  DIFFICULTIES.easy,
  DIFFICULTIES.normal,
  DIFFICULTIES.hard,
  DIFFICULTIES.impossible,
];

export interface KoalaState {
  x: number;
  y: number;
  vx: number;
  tilt: number;
  spinAngle: number;
  spinVelocity: number;
  spinTimer: number;
  slipDriftDir: number;
  invulnTimer: number;
  meteorHitCooldown: number;
  superTimer: number; // remaining seconds of 슈퍼 코알라! mode
  hurtTimer: number;
  happyTimer: number;
  earPhase: number;
  landed: boolean;
  celebrationBounce: number;
  landFlipProgress: number;
}

export interface FallingObject {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  rotationSpeed: number;
  phase: number;
  hit: boolean;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rotation: number;
  rotationSpeed: number;
  shape: 'circle' | 'star' | 'spark' | 'confetti' | 'leaf' | 'smoke' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  strokeColor: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Cloud {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  layer: number;
  alpha: number;
  seed: number;
}

export interface LandingRock {
  x: number;
  width: number;
  height: number;
  moveRange: number;
  moveSpeed: number;
  movePhase: number;
  targetOffset: number;
}

export interface GameHudSnapshot {
  state: GameState;
  difficulty: DifficultyId;
  lives: number;
  maxLives: number;
  score: number;
  bestScore: number;
  altitude: number;
  totalAltitude: number;
  speedMultiplier: number;
  superTimeRemaining: number;
  meteorsSmashed: number;
  elapsedSeconds: number;
  dodgedCount: number;
  heartsCollected: number;
  bananaSlips: number;
  meteorHits: number;
  landingAccuracy: 'perfect' | 'safe' | null;
  landingBonus: number;
  isSpinning: boolean;
  muted: boolean;
  bgmMuted: boolean;
  lifePulseKey: number;
  lastLifeDelta: number;
  godMode: boolean;
  sandboxUsed: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  pointerActive: boolean;
  pointerTargetX: number | null;
}
