import {
  Cloud,
  DifficultyId,
  FallingObject,
  FloatingText,
  KoalaExpression,
  KoalaState,
  LandingRock,
  Particle,
} from './types';

interface RGB {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: RGB, c2: RGB, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1.r, c2.r, clamped));
  const g = Math.round(lerp(c1.g, c2.g, clamped));
  const b = Math.round(lerp(c1.b, c2.b, clamped));
  return `rgb(${r}, ${g}, ${b})`;
}

interface PaletteStop {
  altRatio: number; // 1 = 523,000,000m (space), 0 = ground
  top: RGB;
  mid: RGB;
  bottom: RGB;
  stars: number;
  cloudOpacity: number;
}

interface DifficultyTheme {
  paletteStops: PaletteStop[];
  celestialKind: 'sun' | 'sunset' | 'moon' | 'eclipse';
  sunCoreHigh: string;
  sunCoreLow: string;
  sunHaloHigh: string;
  sunHaloLow: string;
  earthGlowInner: string;
  earthGlowMid: string;
  starColors: string[];
  cloudTint: string;
  cloudShadow: string;
  sunsetCloudTint: string;
  sunsetCloudShadow: string;
  windColor: string;
  borderDeep: string;
  borderGround: string;
  borderRidge: string;
  farMountain: string;
  midHill: string;
  waterTop: string;
  waterBottom: string;
  waterShimmer: string;
  foamColor: string;
  rockTop: string;
  rockMid: string;
  rockBottom: string;
  rockStroke: string;
  rockTopSurfaceA: string;
  rockTopSurfaceB: string;
  rockTopStroke: string;
  bullseyeOuter: string;
  bullseyeAccent: string;
  bullseyeCenter: string;
  flagFill: string;
  flagStroke: string;
  guideArrowFill: string;
}

const DIFFICULTY_THEMES: Record<DifficultyId, DifficultyTheme> = {
  // 하: 맑은 낮 · 에메랄드 숲
  easy: {
    paletteStops: [
      {
        altRatio: 0.0,
        top: { r: 36, g: 132, b: 214 },
        mid: { r: 96, g: 196, b: 238 },
        bottom: { r: 212, g: 248, b: 238 },
        stars: 0,
        cloudOpacity: 0.96,
      },
      {
        altRatio: 0.28,
        top: { r: 28, g: 112, b: 198 },
        mid: { r: 86, g: 184, b: 232 },
        bottom: { r: 196, g: 238, b: 244 },
        stars: 0.06,
        cloudOpacity: 0.92,
      },
      {
        altRatio: 0.56,
        top: { r: 22, g: 88, b: 174 },
        mid: { r: 62, g: 158, b: 224 },
        bottom: { r: 162, g: 224, b: 246 },
        stars: 0.16,
        cloudOpacity: 0.86,
      },
      {
        altRatio: 0.8,
        top: { r: 16, g: 36, b: 86 },
        mid: { r: 32, g: 88, b: 162 },
        bottom: { r: 102, g: 182, b: 226 },
        stars: 0.65,
        cloudOpacity: 0.36,
      },
      {
        altRatio: 1.0,
        top: { r: 10, g: 20, b: 54 },
        mid: { r: 18, g: 46, b: 102 },
        bottom: { r: 44, g: 110, b: 172 },
        stars: 1.0,
        cloudOpacity: 0.1,
      },
    ],
    celestialKind: 'sun',
    sunCoreHigh: '#f8fafc',
    sunCoreLow: '#fff7b8',
    sunHaloHigh: 'rgba(186, 230, 253, 0.32)',
    sunHaloLow: 'rgba(255, 238, 160, 0.42)',
    earthGlowInner: 'rgba(125, 211, 252, ',
    earthGlowMid: 'rgba(52, 211, 153, ',
    starColors: ['255,255,255', '254,249,195'],
    cloudTint: '#ffffff',
    cloudShadow: '#cfe6f7',
    sunsetCloudTint: '#f7fffb',
    sunsetCloudShadow: '#bde0d8',
    windColor: 'rgba(236, 254, 255, ',
    borderDeep: 'rgba(12, 34, 72, 0.36)',
    borderGround: 'rgba(34, 108, 92, 0.62)',
    borderRidge: '#3f8a74',
    farMountain: '#6bb5ae',
    midHill: '#3f8c6c',
    waterTop: '#26a6b8',
    waterBottom: '#166275',
    waterShimmer: 'rgba(230, 255, 250, 0.35)',
    foamColor: 'rgba(240, 255, 252, 0.78)',
    rockTop: '#b4bcc4',
    rockMid: '#86909c',
    rockBottom: '#535e6b',
    rockStroke: '#2f3842',
    rockTopSurfaceA: '#78d463',
    rockTopSurfaceB: '#389643',
    rockTopStroke: '#24632c',
    bullseyeOuter: '#ffffff',
    bullseyeAccent: '#f97316',
    bullseyeCenter: '#ea580c',
    flagFill: '#f97316',
    flagStroke: '#9a3412',
    guideArrowFill: '#f97316',
  },

  // 중: 황금 노을 · 석양 협곡
  normal: {
    paletteStops: [
      {
        altRatio: 0.0,
        top: { r: 78, g: 72, b: 146 },
        mid: { r: 214, g: 120, b: 118 },
        bottom: { r: 252, g: 204, b: 132 },
        stars: 0.08,
        cloudOpacity: 0.95,
      },
      {
        altRatio: 0.28,
        top: { r: 62, g: 64, b: 136 },
        mid: { r: 194, g: 112, b: 126 },
        bottom: { r: 248, g: 186, b: 128 },
        stars: 0.2,
        cloudOpacity: 0.92,
      },
      {
        altRatio: 0.56,
        top: { r: 44, g: 52, b: 122 },
        mid: { r: 142, g: 92, b: 148 },
        bottom: { r: 232, g: 154, b: 138 },
        stars: 0.34,
        cloudOpacity: 0.82,
      },
      {
        altRatio: 0.8,
        top: { r: 24, g: 26, b: 74 },
        mid: { r: 72, g: 56, b: 128 },
        bottom: { r: 176, g: 114, b: 146 },
        stars: 0.72,
        cloudOpacity: 0.36,
      },
      {
        altRatio: 1.0,
        top: { r: 16, g: 14, b: 44 },
        mid: { r: 42, g: 30, b: 84 },
        bottom: { r: 108, g: 68, b: 122 },
        stars: 1.0,
        cloudOpacity: 0.1,
      },
    ],
    celestialKind: 'sunset',
    sunCoreHigh: '#fef3c7',
    sunCoreLow: '#fed7aa',
    sunHaloHigh: 'rgba(253, 186, 116, 0.34)',
    sunHaloLow: 'rgba(251, 146, 60, 0.44)',
    earthGlowInner: 'rgba(253, 186, 116, ',
    earthGlowMid: 'rgba(244, 114, 182, ',
    starColors: ['255,247,214', '253,186,116'],
    cloudTint: '#fff2e6',
    cloudShadow: '#de9d9f',
    sunsetCloudTint: '#ffe8d6',
    sunsetCloudShadow: '#cf828e',
    windColor: 'rgba(255, 237, 213, ',
    borderDeep: 'rgba(34, 18, 54, 0.4)',
    borderGround: 'rgba(116, 56, 54, 0.62)',
    borderRidge: '#9a5448',
    farMountain: '#946d86',
    midHill: '#8e5148',
    waterTop: '#2b7a9b',
    waterBottom: '#3c3b64',
    waterShimmer: 'rgba(255, 224, 178, 0.38)',
    foamColor: 'rgba(255, 238, 214, 0.78)',
    rockTop: '#b89f93',
    rockMid: '#8a6f66',
    rockBottom: '#57433f',
    rockStroke: '#332422',
    rockTopSurfaceA: '#a3b856',
    rockTopSurfaceB: '#5c7834',
    rockTopStroke: '#384a1e',
    bullseyeOuter: '#fff7ed',
    bullseyeAccent: '#ea580c',
    bullseyeCenter: '#c2410c',
    flagFill: '#f59e0b',
    flagStroke: '#92400e',
    guideArrowFill: '#fb923c',
  },

  // 상: 오로라 밤하늘 · 빙하 설산
  hard: {
    paletteStops: [
      {
        altRatio: 0.0,
        top: { r: 12, g: 38, b: 82 },
        mid: { r: 24, g: 98, b: 126 },
        bottom: { r: 112, g: 214, b: 222 },
        stars: 0.42,
        cloudOpacity: 0.88,
      },
      {
        altRatio: 0.28,
        top: { r: 10, g: 28, b: 68 },
        mid: { r: 20, g: 78, b: 114 },
        bottom: { r: 72, g: 176, b: 196 },
        stars: 0.62,
        cloudOpacity: 0.8,
      },
      {
        altRatio: 0.56,
        top: { r: 9, g: 22, b: 56 },
        mid: { r: 20, g: 58, b: 102 },
        bottom: { r: 42, g: 132, b: 164 },
        stars: 0.8,
        cloudOpacity: 0.64,
      },
      {
        altRatio: 0.8,
        top: { r: 6, g: 14, b: 40 },
        mid: { r: 16, g: 40, b: 84 },
        bottom: { r: 28, g: 92, b: 128 },
        stars: 0.94,
        cloudOpacity: 0.34,
      },
      {
        altRatio: 1.0,
        top: { r: 5, g: 10, b: 28 },
        mid: { r: 12, g: 26, b: 62 },
        bottom: { r: 22, g: 64, b: 102 },
        stars: 1.0,
        cloudOpacity: 0.12,
      },
    ],
    celestialKind: 'moon',
    sunCoreHigh: '#ecfeff',
    sunCoreLow: '#e0f2fe',
    sunHaloHigh: 'rgba(103, 232, 249, 0.28)',
    sunHaloLow: 'rgba(52, 211, 153, 0.32)',
    earthGlowInner: 'rgba(52, 211, 153, ',
    earthGlowMid: 'rgba(34, 211, 238, ',
    starColors: ['255,255,255', '165,243,252', '167,243,208'],
    cloudTint: '#e2f1fa',
    cloudShadow: '#7aa5c2',
    sunsetCloudTint: '#d8f3f8',
    sunsetCloudShadow: '#5b8fa8',
    windColor: 'rgba(165, 243, 252, ',
    borderDeep: 'rgba(4, 14, 34, 0.44)',
    borderGround: 'rgba(18, 66, 86, 0.68)',
    borderRidge: '#36758c',
    farMountain: '#a5cce0',
    midHill: '#396f86',
    waterTop: '#166f92',
    waterBottom: '#0b3552',
    waterShimmer: 'rgba(207, 250, 254, 0.42)',
    foamColor: 'rgba(236, 254, 255, 0.84)',
    rockTop: '#8aa0b5',
    rockMid: '#5a7188',
    rockBottom: '#334457',
    rockStroke: '#1c2734',
    rockTopSurfaceA: '#f0f9ff',
    rockTopSurfaceB: '#bae6fd',
    rockTopStroke: '#38bdf8',
    bullseyeOuter: '#ffffff',
    bullseyeAccent: '#f43f5e',
    bullseyeCenter: '#be123c',
    flagFill: '#22d3ee',
    flagStroke: '#0e7490',
    guideArrowFill: '#22d3ee',
  },

  // 임파서블: 보랏빛 우주 · 용암 화산
  impossible: {
    paletteStops: [
      {
        altRatio: 0.0,
        top: { r: 44, g: 16, b: 64 },
        mid: { r: 128, g: 34, b: 78 },
        bottom: { r: 222, g: 102, b: 54 },
        stars: 0.45,
        cloudOpacity: 0.78,
      },
      {
        altRatio: 0.28,
        top: { r: 34, g: 14, b: 56 },
        mid: { r: 106, g: 28, b: 78 },
        bottom: { r: 196, g: 76, b: 66 },
        stars: 0.65,
        cloudOpacity: 0.72,
      },
      {
        altRatio: 0.56,
        top: { r: 26, g: 10, b: 48 },
        mid: { r: 78, g: 22, b: 82 },
        bottom: { r: 152, g: 52, b: 86 },
        stars: 0.82,
        cloudOpacity: 0.56,
      },
      {
        altRatio: 0.8,
        top: { r: 18, g: 8, b: 38 },
        mid: { r: 52, g: 18, b: 68 },
        bottom: { r: 106, g: 36, b: 88 },
        stars: 0.96,
        cloudOpacity: 0.3,
      },
      {
        altRatio: 1.0,
        top: { r: 12, g: 6, b: 28 },
        mid: { r: 32, g: 12, b: 54 },
        bottom: { r: 74, g: 24, b: 78 },
        stars: 1.0,
        cloudOpacity: 0.14,
      },
    ],
    celestialKind: 'eclipse',
    sunCoreHigh: '#1f0b2e',
    sunCoreLow: '#2b0d26',
    sunHaloHigh: 'rgba(217, 70, 239, 0.34)',
    sunHaloLow: 'rgba(249, 115, 22, 0.44)',
    earthGlowInner: 'rgba(244, 63, 94, ',
    earthGlowMid: 'rgba(192, 38, 211, ',
    starColors: ['255,255,255', '245,208,254', '253,224,71'],
    cloudTint: '#e9c8df',
    cloudShadow: '#6d3058',
    sunsetCloudTint: '#ffd3b5',
    sunsetCloudShadow: '#7b2a4a',
    windColor: 'rgba(253, 186, 116, ',
    borderDeep: 'rgba(18, 6, 30, 0.48)',
    borderGround: 'rgba(72, 20, 42, 0.72)',
    borderRidge: '#5c2340',
    farMountain: '#6c345a',
    midHill: '#462038',
    waterTop: '#d95326',
    waterBottom: '#691826',
    waterShimmer: 'rgba(254, 240, 138, 0.48)',
    foamColor: 'rgba(254, 215, 170, 0.85)',
    rockTop: '#6b5e68',
    rockMid: '#433844',
    rockBottom: '#231b26',
    rockStroke: '#140f17',
    rockTopSurfaceA: '#f59e0b',
    rockTopSurfaceB: '#b91c1c',
    rockTopStroke: '#7f1d1d',
    bullseyeOuter: '#ffffff',
    bullseyeAccent: '#06b6d4',
    bullseyeCenter: '#0284c7',
    flagFill: '#facc15',
    flagStroke: '#854d0e',
    guideArrowFill: '#facc15',
  },
};

function sampleSkyColors(
  altRatio: number,
  difficulty: DifficultyId
): {
  top: string;
  mid: string;
  bottom: string;
  stars: number;
  cloudOpacity: number;
} {
  const stops = DIFFICULTY_THEMES[difficulty].paletteStops;
  const clamped = Math.max(0, Math.min(1, altRatio));
  let lower = stops[0];
  let upper = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (clamped >= stops[i].altRatio && clamped <= stops[i + 1].altRatio) {
      lower = stops[i];
      upper = stops[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, upper.altRatio - lower.altRatio);
  const t = (clamped - lower.altRatio) / span;
  return {
    top: lerpColor(lower.top, upper.top, t),
    mid: lerpColor(lower.mid, upper.mid, t),
    bottom: lerpColor(lower.bottom, upper.bottom, t),
    stars: lerp(lower.stars, upper.stars, t),
    cloudOpacity: lerp(lower.cloudOpacity, upper.cloudOpacity, t),
  };
}

export function getCloudVisibility(
  altitudeRatio: number,
  difficulty: DifficultyId = 'normal'
): number {
  return sampleSkyColors(altitudeRatio, difficulty).cloudOpacity;
}

export function drawSkyBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  altitudeRatio: number, // 1 = 523,000,000m (space), 0 = ground
  time: number,
  difficulty: DifficultyId = 'normal'
): void {
  const theme = DIFFICULTY_THEMES[difficulty];
  const sky = sampleSkyColors(altitudeRatio, difficulty);
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle cosmic nebula glows for impossible theme
  if (difficulty === 'impossible') {
    ctx.save();
    const neb1 = ctx.createRadialGradient(
      width * (0.28 + Math.sin(time * 0.15) * 0.04),
      height * 0.34,
      20,
      width * 0.28,
      height * 0.34,
      Math.max(width, height) * 0.42
    );
    neb1.addColorStop(0, 'rgba(192, 38, 211, 0.22)');
    neb1.addColorStop(0.55, 'rgba(126, 34, 206, 0.09)');
    neb1.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, width, height);

    const neb2 = ctx.createRadialGradient(
      width * (0.76 + Math.cos(time * 0.12) * 0.03),
      height * 0.62,
      10,
      width * 0.76,
      height * 0.62,
      Math.max(width, height) * 0.38
    );
    neb2.addColorStop(0, 'rgba(249, 115, 22, 0.18)');
    neb2.addColorStop(0.55, 'rgba(225, 29, 72, 0.08)');
    neb2.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Flowing Aurora Borealis ribbons for hard theme
  if (difficulty === 'hard') {
    ctx.save();
    const ribbons = [
      { yBase: 0.18, amp: 24, freq: 0.0055, speed: 0.65, color: 'rgba(52, 211, 153, 0.18)', band: 86 },
      { yBase: 0.29, amp: 18, freq: 0.007, speed: -0.45, color: 'rgba(34, 211, 238, 0.14)', band: 72 },
      { yBase: 0.24, amp: 22, freq: 0.0045, speed: 0.35, color: 'rgba(167, 139, 250, 0.11)', band: 64 },
    ];
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r];
      const baseY = height * rb.yBase;
      const auroraGrad = ctx.createLinearGradient(0, baseY - rb.band, 0, baseY + rb.band);
      auroraGrad.addColorStop(0, 'rgba(0,0,0,0)');
      auroraGrad.addColorStop(0.45, rb.color);
      auroraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, baseY - rb.band);
      for (let x = 0; x <= width; x += 28) {
        const wy =
          baseY +
          Math.sin(x * rb.freq + time * rb.speed + r * 1.9) * rb.amp +
          Math.cos(x * rb.freq * 1.7 - time * rb.speed * 0.6) * (rb.amp * 0.45);
        ctx.lineTo(x, wy - rb.band * 0.5);
      }
      for (let x = width; x >= 0; x -= 28) {
        const wy =
          baseY +
          Math.sin(x * rb.freq + time * rb.speed + r * 1.9) * rb.amp +
          Math.cos(x * rb.freq * 1.7 - time * rb.speed * 0.6) * (rb.amp * 0.45);
        ctx.lineTo(x, wy + rb.band * 0.55);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft sunlit rays for easy theme at lower altitudes
  if (difficulty === 'easy' && altitudeRatio < 0.72) {
    const rayAlpha = Math.min(0.14, (0.72 - altitudeRatio) * 0.22);
    ctx.save();
    const originX = width * 0.78;
    const originY = height * (0.16 + (1 - altitudeRatio) * 0.16);
    for (let i = 0; i < 4; i++) {
      const ang = 2.0 + i * 0.24 + Math.sin(time * 0.35 + i) * 0.04;
      const spread = 0.085;
      const len = Math.max(width, height) * 1.15;
      const rGrad = ctx.createLinearGradient(
        originX,
        originY,
        originX + Math.cos(ang) * len,
        originY + Math.sin(ang) * len
      );
      rGrad.addColorStop(0, `rgba(255, 251, 214, ${rayAlpha.toFixed(3)})`);
      rGrad.addColorStop(1, 'rgba(255, 251, 214, 0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.cos(ang - spread) * len, originY + Math.sin(ang - spread) * len);
      ctx.lineTo(originX + Math.cos(ang + spread) * len, originY + Math.sin(ang + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Warm sunset shimmer bands for normal theme
  if (difficulty === 'normal' && altitudeRatio < 0.68) {
    ctx.save();
    const bandAlpha = Math.min(0.16, (0.68 - altitudeRatio) * 0.28);
    const bandGrad = ctx.createLinearGradient(0, height * 0.56, 0, height);
    bandGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
    bandGrad.addColorStop(0.55, `rgba(253, 186, 116, ${bandAlpha.toFixed(3)})`);
    bandGrad.addColorStop(1, `rgba(244, 114, 182, ${(bandAlpha * 0.6).toFixed(3)})`);
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, height * 0.56, width, height * 0.44);
    ctx.restore();
  }

  // Twinkling space / stratosphere stars
  if (sky.stars > 0.04) {
    ctx.save();
    const starCount = difficulty === 'hard' || difficulty === 'impossible' ? 56 : 46;
    for (let i = 0; i < starCount; i++) {
      const sx = ((i * 197.3 + 23) % 100) / 100 * width;
      const sy = ((i * 89.7 + 7) % 88) / 100 * height;
      const twinkle = 0.45 + 0.55 * Math.sin(time * (1.8 + (i % 4) * 0.5) + i * 1.9);
      const rgb = theme.starColors[i % theme.starColors.length];
      ctx.fillStyle = `rgba(${rgb},${(sky.stars * twinkle * 0.92).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 2.2 : i % 2 === 0 ? 1.4 : 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ambient floating themed specks (ice glints on hard, embers on impossible, warm dust on easy)
  if (difficulty === 'hard' || difficulty === 'impossible') {
    ctx.save();
    const speckCount = 18;
    for (let i = 0; i < speckCount; i++) {
      const drift = difficulty === 'impossible' ? -1 : -0.7;
      const sx =
        (((i * 97.1 + Math.sin(time * 0.8 + i * 1.3) * 26) % width) + width) % width;
      const rawY = ((time * (42 + (i % 4) * 18) * drift + i * 113) % height + height) % height;
      const alpha = 0.28 + 0.35 * Math.sin(time * 3.2 + i * 2.1);
      ctx.fillStyle =
        difficulty === 'impossible'
          ? i % 2 === 0
            ? `rgba(253, 186, 116, ${alpha.toFixed(3)})`
            : `rgba(244, 63, 94, ${alpha.toFixed(3)})`
          : `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, rawY, i % 3 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Distant Earth atmospheric curve glow at high altitudes
  if (altitudeRatio > 0.55) {
    const earthAlpha = Math.min(0.45, (altitudeRatio - 0.55) * 1.0);
    const arcR = width * 1.45;
    const arcGrad = ctx.createRadialGradient(
      width / 2,
      height + arcR - height * 0.14,
      arcR - 22,
      width / 2,
      height + arcR - height * 0.14,
      arcR + 60
    );
    arcGrad.addColorStop(0, `${theme.earthGlowInner}${earthAlpha.toFixed(3)})`);
    arcGrad.addColorStop(0.5, `${theme.earthGlowMid}${(earthAlpha * 0.35).toFixed(3)})`);
    arcGrad.addColorStop(1, `${theme.earthGlowMid}0)`);
    ctx.fillStyle = arcGrad;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);
  }

  // Celestial body (sun / sunset / crescent moon / ringed eclipse)
  const sunX = width * 0.78;
  const sunY = height * (0.16 + (1 - altitudeRatio) * 0.16);
  const bodyR = Math.min(width, height) * (theme.celestialKind === 'sunset' ? 0.05 : 0.042);
  const glowR = Math.min(width, height) * 0.25;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, glowR);
  sunGrad.addColorStop(
    0,
    theme.celestialKind === 'eclipse'
      ? 'rgba(251, 146, 60, 0.78)'
      : theme.celestialKind === 'moon'
      ? 'rgba(207, 250, 254, 0.72)'
      : '#fff7cf'
  );
  sunGrad.addColorStop(0.28, altitudeRatio > 0.65 ? theme.sunHaloHigh : theme.sunHaloLow);
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, glowR, 0, Math.PI * 2);
  ctx.fill();

  if (theme.celestialKind === 'eclipse') {
    // Glowing corona ring behind dark eclipse disc
    ctx.save();
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sunX, sunY, bodyR * 1.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sunX, sunY, bodyR * 1.95, bodyR * 0.42, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = altitudeRatio > 0.65 ? theme.sunCoreHigh : theme.sunCoreLow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, bodyR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (theme.celestialKind === 'moon') {
    ctx.save();
    ctx.fillStyle = altitudeRatio > 0.65 ? theme.sunCoreHigh : theme.sunCoreLow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, bodyR, 0, Math.PI * 2);
    ctx.fill();
    // Subtle moon crater dots
    ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.beginPath();
    ctx.arc(sunX - bodyR * 0.28, sunY - bodyR * 0.16, bodyR * 0.22, 0, Math.PI * 2);
    ctx.arc(sunX + bodyR * 0.22, sunY + bodyR * 0.28, bodyR * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = altitudeRatio > 0.65 ? theme.sunCoreHigh : theme.sunCoreLow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, bodyR, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCloud(
  ctx: CanvasRenderingContext2D,
  cloud: Cloud,
  altitudeRatio: number,
  difficulty: DifficultyId = 'normal'
): void {
  const vis = getCloudVisibility(altitudeRatio, difficulty);
  if (vis <= 0.04) return;
  const theme = DIFFICULTY_THEMES[difficulty];
  const isLowWarm = altitudeRatio > 0.12 && altitudeRatio < 0.38;
  const tint = isLowWarm ? theme.sunsetCloudTint : theme.cloudTint;
  const shadow = isLowWarm ? theme.sunsetCloudShadow : theme.cloudShadow;
  const { x, y, width, height, alpha } = cloud;
  ctx.save();
  ctx.globalAlpha = alpha * vis;
  ctx.translate(x, y);

  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, height * 0.16, width * 0.48, height * 0.3, 0, 0, Math.PI * 2);
  ctx.ellipse(-width * 0.26, height * 0.14, width * 0.26, height * 0.24, 0, 0, Math.PI * 2);
  ctx.ellipse(width * 0.26, height * 0.15, width * 0.25, height * 0.23, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.ellipse(-width * 0.28, 0, width * 0.25, height * 0.28, 0, 0, Math.PI * 2);
  ctx.ellipse(-width * 0.06, -height * 0.16, width * 0.27, height * 0.38, 0, 0, Math.PI * 2);
  ctx.ellipse(width * 0.19, -height * 0.08, width * 0.23, height * 0.31, 0, 0, Math.PI * 2);
  ctx.ellipse(width * 0.32, height * 0.05, width * 0.19, height * 0.22, 0, 0, Math.PI * 2);
  ctx.ellipse(0, height * 0.04, width * 0.44, height * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawWindLines(
  ctx: CanvasRenderingContext2D,
  _width: number,
  height: number,
  speedRatio: number,
  time: number,
  corridorLeft: number,
  corridorRight: number,
  difficulty: DifficultyId = 'normal'
): void {
  const theme = DIFFICULTY_THEMES[difficulty];
  const intensity = Math.max(0.15, Math.min(1, (speedRatio - 0.5) * 0.72));
  ctx.save();
  ctx.strokeStyle = `${theme.windColor}${(0.12 + intensity * 0.28).toFixed(3)})`;
  ctx.lineWidth = speedRatio > 1.7 ? 2.2 : 1.6;
  ctx.lineCap = 'round';
  const count = speedRatio > 1.5 ? 20 : 14;
  const span = corridorRight - corridorLeft;
  for (let i = 0; i < count; i++) {
    const px = corridorLeft + ((i * 73.13 + 19) % 100) / 100 * span;
    const rawY = ((time * (460 + speedRatio * 340) + i * 167) % (height + 160)) - 80;
    const py = height - rawY;
    const len = 28 + (i % 4) * 16 + speedRatio * 20;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCorridorBorders(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  corridorLeft: number,
  corridorRight: number,
  scrollDistance: number,
  altitudeRatio: number,
  difficulty: DifficultyId = 'normal'
): void {
  const sideWidth = corridorLeft;
  if (sideWidth <= 12) return;

  const theme = DIFFICULTY_THEMES[difficulty];
  const nearGround = Math.max(0, 1 - altitudeRatio * 1.4);
  ctx.save();
  const drawSide = (isLeft: boolean) => {
    const grad = ctx.createLinearGradient(
      isLeft ? 0 : width,
      0,
      isLeft ? corridorLeft : corridorRight,
      0
    );
    grad.addColorStop(0, nearGround > 0.2 ? theme.borderGround : theme.borderDeep);
    grad.addColorStop(1, 'rgba(15, 23, 56, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(isLeft ? 0 : corridorRight, 0, sideWidth, height);

    if (nearGround > 0.05) {
      ctx.fillStyle = theme.borderRidge;
      ctx.globalAlpha = 0.34 * nearGround;
      ctx.beginPath();
      const edgeX = isLeft ? 0 : width;
      ctx.moveTo(edgeX, 0);
      for (let y = 0; y <= height; y += 36) {
        const worldY = y + scrollDistance * 0.25;
        const ridge =
          Math.sin(worldY * 0.008 + (isLeft ? 0 : 2.1)) * 24 +
          Math.sin(worldY * 0.021 + (isLeft ? 1.4 : 4.2)) * 12;
        const x = isLeft
          ? Math.min(corridorLeft - 12, sideWidth * 0.42 + ridge)
          : Math.max(corridorRight + 12, width - sideWidth * 0.42 - ridge);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(edgeX, height);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  };

  drawSide(true);
  drawSide(false);
  ctx.restore();
}

export function drawValleyAndLandingRock(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  rock: LandingRock,
  time: number,
  difficulty: DifficultyId = 'normal'
): void {
  if (groundY > height + 260) return;
  const theme = DIFFICULTY_THEMES[difficulty];
  const waterSurfaceY = groundY + rock.height * 0.62;

  ctx.save();

  // Distant mountain range
  ctx.fillStyle = theme.farMountain;
  ctx.beginPath();
  ctx.moveTo(0, waterSurfaceY + 20);
  const peakCount = 7;
  for (let i = 0; i <= peakCount; i++) {
    const px = (i / peakCount) * width;
    const py =
      waterSurfaceY -
      60 -
      Math.abs(Math.sin(i * 1.37 + 0.5)) * 105 -
      (i % 2 === 0 ? 18 : 0);
    if (i === 0) ctx.lineTo(px, py);
    else {
      const prevX = ((i - 1) / peakCount) * width;
      ctx.quadraticCurveTo((prevX + px) / 2, py - 24, px, py + 12);
    }
  }
  ctx.lineTo(width, waterSurfaceY + 20);
  ctx.closePath();
  ctx.fill();

  // Midground hills
  ctx.fillStyle = theme.midHill;
  ctx.beginPath();
  ctx.moveTo(0, waterSurfaceY + 30);
  for (let x = 0; x <= width + 60; x += 60) {
    const hy = waterSurfaceY - 24 - Math.sin(x * 0.011 + 1.2) * 28 - Math.cos(x * 0.024) * 14;
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(width, waterSurfaceY + 30);
  ctx.closePath();
  ctx.fill();

  // River / fjord / magma surface
  const waterGrad = ctx.createLinearGradient(0, waterSurfaceY, 0, Math.max(height + 120, waterSurfaceY + 180));
  waterGrad.addColorStop(0, theme.waterTop);
  waterGrad.addColorStop(1, theme.waterBottom);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterSurfaceY, width, Math.max(height + 240, 400));

  // Surface shimmer lines
  ctx.strokeStyle = theme.waterShimmer;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const rx = ((i * 113 + Math.sin(time * 0.8 + i) * 32) % (width + 80)) - 40;
    const ry = waterSurfaceY + 14 + (i % 4) * 18;
    const rLen = 24 + (i % 3) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rLen, ry);
    ctx.stroke();
  }

  // Rock shadow in surface
  ctx.fillStyle = 'rgba(10, 22, 36, 0.36)';
  ctx.beginPath();
  ctx.ellipse(rock.x, waterSurfaceY + 12, rock.width * 0.62, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Landing rock boulder
  const rw = rock.width;
  const rh = rock.height;
  const rx = rock.x;
  const topY = groundY;
  const bottomY = groundY + rh + 48;

  const rockGrad = ctx.createLinearGradient(rx - rw * 0.55, topY, rx + rw * 0.55, bottomY);
  rockGrad.addColorStop(0, theme.rockTop);
  rockGrad.addColorStop(0.45, theme.rockMid);
  rockGrad.addColorStop(1, theme.rockBottom);
  ctx.fillStyle = rockGrad;
  ctx.strokeStyle = theme.rockStroke;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(rx - rw * 0.48, topY + 6);
  ctx.quadraticCurveTo(rx - rw * 0.58, topY + rh * 0.35, rx - rw * 0.56, bottomY);
  ctx.lineTo(rx + rw * 0.58, bottomY);
  ctx.quadraticCurveTo(rx + rw * 0.62, topY + rh * 0.42, rx + rw * 0.48, topY + 6);
  ctx.quadraticCurveTo(rx, topY - 8, rx - rw * 0.48, topY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Facet highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(rx - rw * 0.4, topY + 16);
  ctx.lineTo(rx - rw * 0.12, topY + 20);
  ctx.lineTo(rx - rw * 0.2, topY + rh * 0.55);
  ctx.lineTo(rx - rw * 0.45, topY + rh * 0.48);
  ctx.closePath();
  ctx.fill();

  // Cracks (glowing amber veins on impossible!)
  ctx.strokeStyle =
    difficulty === 'impossible' ? 'rgba(251, 146, 60, 0.65)' : 'rgba(42, 48, 58, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx + rw * 0.14, topY + 26);
  ctx.lineTo(rx + rw * 0.22, topY + 52);
  ctx.lineTo(rx + rw * 0.12, topY + 72);
  ctx.moveTo(rx - rw * 0.22, topY + 46);
  ctx.lineTo(rx - rw * 0.14, topY + 64);
  ctx.stroke();

  // Themed top cap (moss / autumn olive / snowcap / ember crust)
  const capGrad = ctx.createLinearGradient(rx, topY - 8, rx, topY + 24);
  capGrad.addColorStop(0, theme.rockTopSurfaceA);
  capGrad.addColorStop(1, theme.rockTopSurfaceB);
  ctx.fillStyle = capGrad;
  ctx.strokeStyle = theme.rockTopStroke;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(rx, topY + 6, rw * 0.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Target bullseye
  ctx.save();
  ctx.translate(rx + rock.targetOffset, topY + 5);
  ctx.scale(1, 0.34);
  const pulse = 1 + 0.04 * Math.sin(time * 5);

  ctx.fillStyle = theme.bullseyeOuter;
  ctx.beginPath();
  ctx.arc(0, 0, rw * 0.26 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.bullseyeAccent;
  ctx.beginPath();
  ctx.arc(0, 0, rw * 0.18 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.bullseyeOuter;
  ctx.beginPath();
  ctx.arc(0, 0, rw * 0.1 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.bullseyeCenter;
  ctx.beginPath();
  ctx.arc(0, 0, rw * 0.045 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Waving flag
  const flagX = rx + rw * 0.38;
  const flagBaseY = topY + 4;
  ctx.strokeStyle = '#4a3525';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(flagX, flagBaseY);
  ctx.lineTo(flagX, flagBaseY - 38);
  ctx.stroke();

  const wave = Math.sin(time * 6) * 4;
  ctx.fillStyle = theme.flagFill;
  ctx.strokeStyle = theme.flagStroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(flagX, flagBaseY - 37);
  ctx.quadraticCurveTo(flagX + 14, flagBaseY - 35 + wave, flagX + 26, flagBaseY - 28 + wave * 0.6);
  ctx.lineTo(flagX, flagBaseY - 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Foam / glow line
  ctx.strokeStyle = theme.foamColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx - rw * 0.62, waterSurfaceY + 4);
  ctx.quadraticCurveTo(rx - rw * 0.3, waterSurfaceY + 11 + Math.sin(time * 4) * 2, rx, waterSurfaceY + 6);
  ctx.quadraticCurveTo(rx + rw * 0.3, waterSurfaceY + 11 + Math.cos(time * 4) * 2, rx + rw * 0.64, waterSurfaceY + 4);
  ctx.stroke();

  ctx.restore();
}

export function drawLandingGuideArrow(
  ctx: CanvasRenderingContext2D,
  rockX: number,
  height: number,
  time: number,
  alpha: number,
  difficulty: DifficultyId = 'normal'
): void {
  if (alpha <= 0.02) return;
  const theme = DIFFICULTY_THEMES[difficulty];
  const y = height - 42 + Math.sin(time * 7) * 5;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(rockX, y);

  ctx.fillStyle = theme.guideArrowFill;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, -16);
  ctx.lineTo(5, -16);
  ctx.lineTo(5, -4);
  ctx.lineTo(14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px "Jua", sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.55)';
  ctx.shadowBlur = 4;
  ctx.fillText('착지 바위', 0, -23);

  ctx.restore();
}

export function drawKoala(
  ctx: CanvasRenderingContext2D,
  koala: KoalaState,
  time: number,
  scale: number = 1
): void {
  const isSuper = koala.superTimer > 0 && !koala.landed;
  let expr: KoalaExpression = 'determined';
  if (koala.landed || koala.happyTimer > 0) expr = 'happy';
  else if (isSuper) expr = 'super';
  else if (koala.hurtTimer > 0) expr = 'hurt';
  else if (koala.spinTimer > 0) expr = 'dizzy';

  // Blink flicker only when in normal post-hit invulnerability (not hiding dizzy spin hits!)
  const blinkOff =
    koala.invulnTimer > 0 &&
    koala.spinTimer <= 0 &&
    !isSuper &&
    Math.floor(koala.invulnTimer * 16) % 2 === 0;

  ctx.save();
  ctx.translate(koala.x, koala.y + koala.celebrationBounce);

  // Head points strictly DOWN while falling (landFlipProgress = 0); flips upright upon safe rock landing
  const flipAngle = koala.landFlipProgress * Math.PI;
  const totalRotation = koala.spinAngle + koala.tilt + flipAngle;
  ctx.rotate(totalRotation);
  ctx.scale(scale, scale);

  if (blinkOff) {
    ctx.globalAlpha = 0.45;
  }

  // Radiant golden smash shield aura during 슈퍼 코알라! mode
  if (isSuper) {
    const auraPulse = 1 + 0.08 * Math.sin(time * 22);
    const auraR = 56 * auraPulse;
    const auraGrad = ctx.createRadialGradient(0, 2, 18, 0, 2, auraR);
    auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    auraGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.34)');
    auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 2, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([12, 6]);
    ctx.lineDashOffset = -time * 90;
    ctx.beginPath();
    ctx.arc(0, 2, 50 * auraPulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Fluttering crimson superhero cape billowing upward in the wind!
    ctx.save();
    const capeWave = Math.sin(time * 26) * 7;
    const capeGrad = ctx.createLinearGradient(0, 4, 0, -56);
    capeGrad.addColorStop(0, '#dc2626');
    capeGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = capeGrad;
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.quadraticCurveTo(-30 + capeWave * 0.5, -28, -24 + capeWave, -52);
    ctx.quadraticCurveTo(0, -44 - capeWave * 0.4, 24 - capeWave * 0.6, -52);
    ctx.quadraticCurveTo(30 + capeWave * 0.4, -28, 16, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Yellow slip ring while spinning on banana peel
  if (koala.spinTimer > 0) {
    ctx.save();
    ctx.strokeStyle =
      koala.hurtTimer > 0 ? 'rgba(248, 113, 113, 0.92)' : 'rgba(254, 240, 138, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 2, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const outline = '#323a46';
  const furMain = koala.hurtTimer > 0 ? '#a99fa8' : '#8d98a5';
  const furShade = '#6e7987';
  const furLight = '#e9edf2';
  const earInner = '#f2c6c2';

  const earFlap = koala.landed
    ? Math.sin(time * 4) * 0.06
    : Math.sin(koala.earPhase) * (isSuper ? 0.24 : 0.16);

  // Tail (top)
  ctx.fillStyle = furLight;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -31, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Legs (pointing upward toward sky)
  ctx.fillStyle = furShade;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  const legKick = koala.landed ? 0 : Math.sin(koala.earPhase * 0.9) * 3;
  ctx.save();
  ctx.translate(-12, -23);
  ctx.rotate(-0.2 + legKick * 0.04);
  ctx.beginPath();
  ctx.ellipse(0, -7, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#474f5c';
  ctx.beginPath();
  ctx.ellipse(0, -14, 5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(12, -23);
  ctx.rotate(0.2 - legKick * 0.04);
  ctx.fillStyle = furShade;
  ctx.beginPath();
  ctx.ellipse(0, -7, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#474f5c';
  ctx.beginPath();
  ctx.ellipse(0, -14, 5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Arms
  ctx.save();
  ctx.translate(-18, -5);
  ctx.rotate(-0.62);
  ctx.fillStyle = furMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-9, 0, 12, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#474f5c';
  ctx.beginPath();
  ctx.arc(-18, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(18, -5);
  ctx.rotate(0.62);
  ctx.fillStyle = furMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(9, 0, 12, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#474f5c';
  ctx.beginPath();
  ctx.arc(18, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Torso
  ctx.fillStyle = furMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -11, 20, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.ellipse(0, -11, 11.5, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mini heroic S emblem on chest during 슈퍼 코알라! mode
  if (isSuper) {
    ctx.save();
    ctx.translate(0, -10);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(-7.5, -1);
    ctx.lineTo(-5, -6);
    ctx.lineTo(5, -6);
    ctx.lineTo(7.5, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 9px "Jua", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, -0.5);
    ctx.restore();
  }

  // Ears
  ctx.save();
  ctx.translate(-21, 9);
  ctx.rotate(-0.35 + earFlap);
  ctx.fillStyle = furMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.arc(1, 0, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = earInner;
  ctx.beginPath();
  ctx.arc(2, 1, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(21, 9);
  ctx.rotate(0.35 - earFlap);
  ctx.fillStyle = furMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.arc(-1, 0, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = earInner;
  ctx.beginPath();
  ctx.arc(-2, 1, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head pointing DOWNWARD at y = +14
  const headGrad = ctx.createRadialGradient(-4, 18, 4, 0, 14, 24);
  headGrad.addColorStop(0, koala.hurtTimer > 0 ? '#c4b1b7' : '#a3aebc');
  headGrad.addColorStop(1, koala.hurtTimer > 0 ? '#8a727a' : '#7c8796');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.ellipse(0, 14, 21.5, 19.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fur tuft pointing down
  ctx.fillStyle = koala.hurtTimer > 0 ? '#c4b1b7' : '#aeb8c5';
  ctx.beginPath();
  ctx.moveTo(-6, 31);
  ctx.lineTo(0, 36);
  ctx.lineTo(6, 31);
  ctx.closePath();
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 143, 152, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-12, 13, 4.4, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(12, 13, 4.4, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  if (expr === 'hurt') {
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 14);
    ctx.lineTo(-7, 17);
    ctx.lineTo(-12, 20);
    ctx.moveTo(12, 14);
    ctx.lineTo(7, 17);
    ctx.lineTo(12, 20);
    ctx.stroke();
  } else if (expr === 'dizzy') {
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.9;
    for (const ex of [-9.5, 9.5]) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.8; a += 0.35) {
        const rr = 0.8 + a * 0.36;
        const sx = ex + Math.cos(a + time * 10) * rr;
        const sy = 16.5 + Math.sin(a + time * 10) * rr;
        if (a === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
  } else if (expr === 'happy') {
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-9.5, 16, 4.2, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9.5, 16, 4.2, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else if (expr === 'super') {
    // Glowing golden hero eyes!
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-9.5, 16.5, 4.1, 0, Math.PI * 2);
    ctx.arc(9.5, 16.5, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14.5, 22.5);
    ctx.lineTo(-5.5, 20.5);
    ctx.moveTo(14.5, 22.5);
    ctx.lineTo(5.5, 20.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1e242e';
    ctx.beginPath();
    ctx.arc(-9.5, 16.5, 3.8, 0, Math.PI * 2);
    ctx.arc(9.5, 16.5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8.3, 18, 1.5, 0, Math.PI * 2);
    ctx.arc(10.7, 18, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#323a46';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.5, 22);
    ctx.lineTo(-6.5, 20.5);
    ctx.moveTo(13.5, 22);
    ctx.lineTo(6.5, 20.5);
    ctx.stroke();
  }

  // Big koala nose pointing downward
  ctx.fillStyle = '#2b2f38';
  ctx.strokeStyle = '#1b1f26';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 21.5, 6.2, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-1.8, 24.5, 2, 2.8, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Orbiting dizzy stars during banana slip
  if (koala.spinTimer > 0) {
    ctx.save();
    ctx.translate(koala.x, koala.y);
    for (let i = 0; i < 3; i++) {
      const ang = time * 6.5 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 38;
      const sy = Math.sin(ang) * 18 - 10;
      drawMiniStar(ctx, sx, sy, 6.5, '#facc15', '#a16207');
    }
    ctx.restore();
  }
}

function drawMiniStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawFallingObject(
  ctx: CanvasRenderingContext2D,
  obj: FallingObject,
  time: number
): void {
  if (obj.kind === 'meteor') drawMeteor(ctx, obj, time);
  else if (obj.kind === 'banana') drawBanana(ctx, obj, time);
  else if (obj.kind === 'superS') drawSuperS(ctx, obj, time);
  else drawHeart(ctx, obj, time);
}

function drawMeteor(ctx: CanvasRenderingContext2D, obj: FallingObject, time: number): void {
  const r = obj.radius * obj.scale;
  ctx.save();
  ctx.translate(obj.x, obj.y);

  const flameFlicker = 1 + 0.16 * Math.sin(time * 24 + obj.phase);
  const trailGrad = ctx.createRadialGradient(0, r * 0.4, r * 0.2, 0, r * 0.85, r * 1.9 * flameFlicker);
  trailGrad.addColorStop(0, 'rgba(255, 226, 112, 0.92)');
  trailGrad.addColorStop(0.4, 'rgba(249, 115, 22, 0.65)');
  trailGrad.addColorStop(0.75, 'rgba(220, 38, 38, 0.22)');
  trailGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = trailGrad;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.85, r * 1.35, r * 1.75 * flameFlicker, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(-r * 0.78, 0);
  ctx.quadraticCurveTo(-r * 0.55, r * 1.65 * flameFlicker, -r * 0.18, r * 1.45);
  ctx.quadraticCurveTo(0, r * 2.1 * flameFlicker, r * 0.22, r * 1.45);
  ctx.quadraticCurveTo(r * 0.65, r * 1.6 * flameFlicker, r * 0.78, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, 0);
  ctx.quadraticCurveTo(0, r * 1.45 * flameFlicker, r * 0.46, 0);
  ctx.closePath();
  ctx.fill();

  ctx.rotate(obj.rotation);
  const pts = [
    [-0.95, -0.2],
    [-0.78, -0.76],
    [-0.22, -0.98],
    [0.36, -0.84],
    [0.86, -0.52],
    [0.98, 0.1],
    [0.72, 0.68],
    [0.24, 0.94],
    [-0.38, 0.88],
    [-0.86, 0.48],
  ];

  const rockGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 1.1);
  rockGrad.addColorStop(0, '#6e6261');
  rockGrad.addColorStop(0.55, '#463b3b');
  rockGrad.addColorStop(1, '#261e1e');
  ctx.fillStyle = rockGrad;
  ctx.strokeStyle = '#1c1515';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * r, py * r);
    else ctx.lineTo(px * r, py * r);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#332828';
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.24, r * 0.26, r * 0.2, 0.3, 0, Math.PI * 2);
  ctx.ellipse(r * 0.34, r * 0.26, r * 0.22, r * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.15, -r * 0.55);
  ctx.lineTo(r * 0.08, -r * 0.08);
  ctx.lineTo(r * 0.42, -r * 0.18);
  ctx.moveTo(r * 0.08, -r * 0.08);
  ctx.lineTo(-r * 0.08, r * 0.46);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(r * 0.08, -r * 0.08, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBanana(ctx: CanvasRenderingContext2D, obj: FallingObject, time: number): void {
  const r = obj.radius * obj.scale;
  ctx.save();
  ctx.translate(obj.x, obj.y);

  const glow = 0.22 + 0.08 * Math.sin(time * 6 + obj.phase);
  ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(obj.rotation);
  const s = r / 24;
  ctx.scale(s, s);

  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';

  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.bezierCurveTo(-10, -8, -22, 4, -24, 15);
  ctx.quadraticCurveTo(-14, 12, -8, 1);
  ctx.quadraticCurveTo(-4, -5, 0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.bezierCurveTo(10, -8, 22, 4, 24, 15);
  ctx.quadraticCurveTo(14, 12, 8, 1);
  ctx.quadraticCurveTo(4, -5, 0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.quadraticCurveTo(-8, 6, 0, 17);
  ctx.quadraticCurveTo(8, 6, 4, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1, -6);
  ctx.quadraticCurveTo(-2, 4, 0, 10);
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-3.5, -20, 7, 8, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(-23, 14.5, 2.2, 0, Math.PI * 2);
  ctx.arc(23, 14.5, 2.2, 0, Math.PI * 2);
  ctx.arc(0, 16.5, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, obj: FallingObject, time: number): void {
  const pulse = 1 + 0.1 * Math.sin(time * 6.5 + obj.phase);
  const r = obj.radius * obj.scale * pulse;
  ctx.save();
  ctx.translate(obj.x, obj.y);

  const auraGrad = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.65);
  auraGrad.addColorStop(0, 'rgba(251, 113, 133, 0.65)');
  auraGrad.addColorStop(0.6, 'rgba(244, 63, 94, 0.22)');
  auraGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(time * 3.8 + obj.phase) * 0.12);

  const s = r / 20;
  ctx.save();
  ctx.scale(s, s);
  const heartGrad = ctx.createLinearGradient(0, -16, 0, 18);
  heartGrad.addColorStop(0, '#fb7185');
  heartGrad.addColorStop(0.5, '#f43f5e');
  heartGrad.addColorStop(1, '#be123c');

  ctx.fillStyle = heartGrad;
  ctx.strokeStyle = '#fff1f2';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.bezierCurveTo(-22, 2, -22, -17, -9, -17);
  ctx.bezierCurveTo(-3, -17, 0, -11, 0, -8);
  ctx.bezierCurveTo(0, -11, 3, -17, 9, -17);
  ctx.bezierCurveTo(22, -17, 22, 2, 0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-7.5, -8.5, 4.2, 2.6, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const spX = r * 0.85;
  const spY = -r * 0.72 + Math.sin(time * 8 + obj.phase) * 2.5;
  drawMiniStar(ctx, spX, spY, 4.6, '#fef08a', '#f59e0b');

  ctx.restore();
}

function drawSuperS(ctx: CanvasRenderingContext2D, obj: FallingObject, time: number): void {
  const pulse = 1 + 0.1 * Math.sin(time * 7.5 + obj.phase);
  const r = obj.radius * obj.scale * pulse;
  ctx.save();
  ctx.translate(obj.x, obj.y);

  // Radiant golden-orange halo aura
  const auraGrad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.8);
  auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
  auraGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.42)');
  auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(time * 3.5 + obj.phase) * 0.1);

  const s = r / 21;
  ctx.save();
  ctx.scale(s, s);

  // Classic heroic diamond shield crest
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 21);
  ctx.lineTo(-22, -4);
  ctx.lineTo(-14, -18);
  ctx.lineTo(14, -18);
  ctx.lineTo(22, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner dark crimson border sheen
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 16.5);
  ctx.lineTo(-17.5, -3.5);
  ctx.lineTo(-11.5, -14);
  ctx.lineTo(11.5, -14);
  ctx.lineTo(17.5, -3.5);
  ctx.closePath();
  ctx.stroke();

  // Bold uppercase S emblem!
  ctx.font = '900 28px "Jua", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7f1d1d';
  ctx.strokeText('S', 0, 1);
  ctx.fillStyle = '#fef08a';
  ctx.fillText('S', 0, 1);

  ctx.restore();

  // Orbiting gold sparkles
  for (let i = 0; i < 2; i++) {
    const ang = time * 5.2 + i * Math.PI + obj.phase;
    drawMiniStar(ctx, Math.cos(ang) * r * 1.18, Math.sin(ang) * r * 0.92, 5.2, '#fef08a', '#b45309');
  }

  ctx.restore();
}

export function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const ratio = Math.max(0, p.life / p.maxLife);
  ctx.save();
  ctx.globalAlpha = p.alpha * ratio;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (p.shape === 'ring') {
    const ringRadius = p.size * (1.8 - ratio * 0.8);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3.2 * ratio;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.shape === 'star') {
    drawMiniStar(ctx, 0, 0, p.size * (0.6 + ratio * 0.4), p.color, '#ffffff');
  } else if (p.shape === 'confetti') {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
  } else if (p.shape === 'leaf') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === 'spark') {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 1.1, -p.size * 0.28, p.size * 2.2, p.size * 0.56);
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * (0.45 + ratio * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText): void {
  const ratio = Math.max(0, ft.life / ft.maxLife);
  const popScale = ratio > 0.82 ? 1 + (1 - ratio) * 1.6 : 1;
  ctx.save();
  ctx.globalAlpha = Math.min(1, ratio * 1.5);
  ctx.translate(ft.x, ft.y);
  ctx.scale(ft.scale * popScale, ft.scale * popScale);
  ctx.font = '700 22px "Jua", "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ft.strokeColor;
  ctx.strokeText(ft.text, 0, 0);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, 0, 0);
  ctx.restore();
}
