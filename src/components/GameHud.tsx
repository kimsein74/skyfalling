import { Heart, Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { DIFFICULTIES, GameHudSnapshot, SUPER_DURATION_SECONDS } from '../game/types';

interface GameHudProps {
  hud: GameHudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleBgmMute: () => void;
}

export function GameHud({ hud, onTogglePause, onToggleMute, onToggleBgmMute }: GameHudProps) {
  const progress = Math.max(
    0,
    Math.min(1, 1 - hud.altitude / Math.max(1, hud.totalAltitude))
  );
  const diffLabel = DIFFICULTIES[hud.difficulty].label;
  const isImpossible = hud.difficulty === 'impossible';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-3">
        {/* Top-left: Lives Arcade Plate */}
        <div
          key={hud.lifePulseKey}
          className={`flex items-center gap-1.5 rounded-2xl border-2 border-slate-300/25 bg-gradient-to-b from-slate-800/90 to-slate-950/92 px-3 py-2 shadow-[0_4px_0_rgba(2,6,23,0.65)] backdrop-blur-sm ${
            hud.lifePulseKey > 0 ? 'animate-heart-pop' : ''
          }`}
          aria-label={`목숨 ${hud.lives}개`}
        >
          <div className="flex items-center gap-1">
            {Array.from({ length: hud.maxLives }).map((_, idx) => {
              const filled = idx < hud.lives;
              return (
                <Heart
                  key={idx}
                  className={`h-5 w-5 transition-transform duration-150 ${
                    filled
                      ? 'fill-rose-500 text-rose-200 drop-shadow-[0_2px_4px_rgba(244,63,94,0.6)]'
                      : 'fill-slate-700/70 text-slate-600/80'
                  }`}
                />
              );
            })}
          </div>
          <span className="font-logo ml-1 text-base leading-none tabular-nums text-white">
            {hud.lives}
          </span>
        </div>

        {/* Top-center: Arcade Altitude & Speed Meter */}
        <div className="hidden min-w-0 flex-1 flex-col items-center gap-1.5 rounded-2xl border-2 border-amber-200/30 bg-gradient-to-b from-slate-800/90 to-slate-950/92 px-5 py-2 shadow-[0_4px_0_rgba(2,6,23,0.65)] backdrop-blur-sm sm:flex sm:max-w-sm">
          <div className="flex w-full items-baseline justify-between gap-3">
            <span
              className={`font-display text-xs tracking-wide whitespace-nowrap ${
                isImpossible ? 'text-rose-400' : 'text-sky-300'
              }`}
            >
              {diffLabel} · {hud.speedMultiplier.toFixed(1)}x
            </span>
            <span className="font-logo text-lg leading-none tabular-nums tracking-wide text-amber-300 arcade-stroke">
              {hud.altitude.toLocaleString()}m
            </span>
          </div>
          <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-white/15 bg-slate-950/80 p-0.5">
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-orange-500 transition-transform duration-100 ease-out"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </div>

        {/* Top-right: Score Plate + Beveled Icon Buttons */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex flex-col items-end rounded-2xl border-2 border-amber-200/30 bg-gradient-to-b from-slate-800/90 to-slate-950/92 px-3.5 py-1.5 shadow-[0_4px_0_rgba(2,6,23,0.65)] backdrop-blur-sm">
            <span className="text-[10px] font-bold tracking-widest text-amber-200/80 leading-none">
              SCORE
            </span>
            <span className="font-logo text-lg leading-tight tabular-nums text-white sm:text-xl">
              {hud.score.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleBgmMute}
            aria-label={hud.bgmMuted ? '배경음악 켜기' : '배경음악 끄기'}
            title={hud.bgmMuted ? '배경음악 켜기' : '배경음악 끄기'}
            className={`relative flex h-11 w-11 items-center justify-center rounded-xl border-2 border-b-4 border-b-slate-950 shadow-md transition active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
              hud.bgmMuted
                ? 'border-slate-500/30 bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-slate-400'
                : 'border-amber-200/35 bg-gradient-to-b from-slate-700/95 to-slate-900/95 text-amber-200'
            }`}
          >
            <Music className="h-5 w-5" />
            {hud.bgmMuted && (
              <span className="absolute h-0.5 w-7 -rotate-45 rounded-full bg-rose-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? '소리 켜기' : '소리 끄기'}
            title={hud.muted ? '소리 켜기' : '소리 끄기'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-slate-300/30 border-b-4 border-b-slate-950 bg-gradient-to-b from-slate-700/95 to-slate-900/95 text-white shadow-md transition active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label={hud.state === 'PAUSED' ? '게임 재개' : '일시 정지'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-slate-300/30 border-b-4 border-b-slate-950 bg-gradient-to-b from-slate-700/95 to-slate-900/95 text-white shadow-md transition active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            {hud.state === 'PAUSED' ? (
              <Play className="h-5 w-5 fill-current" />
            ) : (
              <Pause className="h-5 w-5 fill-current" />
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile altitude & speed bar */}
      <div className="mx-auto mt-2 flex max-w-sm items-center gap-2 rounded-xl border border-amber-200/25 bg-slate-950/75 px-3 py-1.5 backdrop-blur-sm sm:hidden">
        <span className={`font-display text-xs whitespace-nowrap ${isImpossible ? 'text-rose-400' : 'text-sky-300'}`}>
          {diffLabel} {hud.speedMultiplier.toFixed(1)}x
        </span>
        <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-slate-800 p-0.5">
          <div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-cyan-400 to-orange-500 transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        <span className="font-logo text-xs whitespace-nowrap tabular-nums text-amber-300">
          {hud.altitude.toLocaleString()}m
        </span>
      </div>

      {/* Active 슈퍼 코알라! Fever Gauge */}
      {hud.superTimeRemaining > 0 && hud.state === 'PLAYING' && (
        <div className="animate-super-glow mx-auto mt-2.5 flex max-w-xs items-center gap-2.5 rounded-2xl border-2 border-yellow-300 bg-gradient-to-b from-red-600 to-red-800 px-3.5 py-2 text-white">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-yellow-200 bg-red-900 font-logo text-sm text-yellow-300">
            S
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex items-baseline justify-between text-xs leading-none">
              <span className="font-display text-yellow-200">슈퍼 코알라!</span>
              <span className="font-logo tabular-nums text-yellow-100">
                {hud.superTimeRemaining.toFixed(1)}s
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-red-950/90 p-0.5">
              <div
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-yellow-100 via-yellow-300 to-amber-500 transition-transform duration-75 ease-linear"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.superTimeRemaining / SUPER_DURATION_SECONDS))})` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Banana slip callout */}
      {hud.isSpinning && hud.state === 'PLAYING' && (
        <div className="mt-2 flex justify-center">
          <span className="font-display arcade-stroke text-lg tracking-wide text-yellow-300">
            {hud.superTimeRemaining > 0 ? '미끄러짐!' : '미끄러짐! 운석 조심!'}
          </span>
        </div>
      )}
    </header>
  );
}
