import { HelpCircle, Lock, LogIn, LogOut, Megaphone, Music, Play, RotateCcw, Trophy, User } from 'lucide-react';
import { AuthUser } from '../game/accountStore';
import { GameLiveConfig } from '../game/adminStore';
import { KoalaLogo } from './KoalaLogo';
import {
  DIFFICULTIES,
  DIFFICULTY_LIST,
  DifficultyId,
  GameHudSnapshot,
  TOTAL_ALTITUDE_METERS,
} from '../game/types';

function MeteorIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
      <ellipse cx="20" cy="25" rx="11" ry="12" fill="#fb923c" opacity="0.7" />
      <polygon
        points="11,14 16,7 25,8 30,15 28,23 21,27 12,24"
        fill="#4b4242"
        stroke="#1c1515"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M18 11 L20 18 L25 16" stroke="#fb923c" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="20" cy="18" r="2" fill="#fde047" />
    </svg>
  );
}

function BananaIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
      <path
        d="M20 12 C13 16, 7 24, 6 31 C11 29, 15 22, 18 16 Z"
        fill="#eab308"
        stroke="#713f12"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M20 12 C27 16, 33 24, 34 31 C29 29, 25 22, 22 16 Z"
        fill="#facc15"
        stroke="#713f12"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M17 13 Q14 25 20 32 Q26 25 23 13 Z"
        fill="#fef08a"
        stroke="#713f12"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="17.5" y="7" width="5" height="6" rx="1.5" fill="#78350f" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
      <path
        d="M20 32 C6 22, 6 10, 14 10 C18 10, 20 14, 20 16 C20 14, 22 10, 26 10 C34 10, 34 22, 20 32 Z"
        fill="#f43f5e"
        stroke="#fff1f2"
        strokeWidth="2.2"
      />
      <ellipse cx="14.5" cy="15.5" rx="2.6" ry="1.6" fill="#ffffff" opacity="0.65" transform="rotate(-25 14.5 15.5)" />
    </svg>
  );
}

function RockIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
      <path
        d="M6 21 Q20 15 34 21 L36 33 L4 33 Z"
        fill="#7e8896"
        stroke="#333a45"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cx="20" cy="20" rx="14" ry="5" fill="#5fb955" stroke="#295e2f" strokeWidth="1.8" />
      <ellipse cx="20" cy="20" rx="6" ry="2.2" fill="#ffffff" />
      <ellipse cx="20" cy="20" rx="3.5" ry="1.3" fill="#f97316" />
    </svg>
  );
}

function SuperSIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
      <polygon
        points="20,35 5,17 11,7 29,7 35,17"
        fill="#dc2626"
        stroke="#fde047"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <text
        x="20"
        y="24"
        textAnchor="middle"
        fill="#fef08a"
        fontSize="18"
        fontWeight="900"
        fontFamily="Black Ops One, Jua, sans-serif"
      >
        S
      </text>
    </svg>
  );
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m > 0 ? `${m}분 ${s}초` : `${s}초`;
}

interface TitleOverlayProps {
  difficulty: DifficultyId;
  bestScore: number;
  bgmMuted: boolean;
  currentUser: AuthUser | null;
  liveConfig: GameLiveConfig;
  creatorUnlocked: boolean;
  onSelectDifficulty: (id: DifficultyId) => void;
  onStart: () => void;
  onToggleBgmMute: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenRanking: () => void;
  onOpenTutorial: () => void;
}

export function TitleOverlay({
  difficulty,
  bestScore,
  bgmMuted,
  currentUser,
  liveConfig,
  creatorUnlocked,
  onSelectDifficulty,
  onStart,
  onToggleBgmMute,
  onOpenAuth,
  onLogout,
  onOpenRanking,
  onOpenTutorial,
}: TitleOverlayProps) {
  const activeDiff = DIFFICULTIES[difficulty];
  const isMaintenanceBlocked = liveConfig.maintenanceMode && !creatorUnlocked;
  const showAnnouncement =
    liveConfig.announcementEnabled && liveConfig.announcement.trim().length > 0;
  const hasEventBoost =
    Math.abs(liveConfig.scoreMultiplier - 1) > 0.01 ||
    Math.abs(liveConfig.speedMultiplier - 1) > 0.01 ||
    Math.abs(liveConfig.meteorRateMultiplier - 1) > 0.01 ||
    Math.abs(liveConfig.heartRateMultiplier - 1) > 0.01 ||
    Math.abs(liveConfig.superRateMultiplier - 1) > 0.01 ||
    Math.abs(liveConfig.rockWidthMultiplier - 1) > 0.01;
  const bannerToneClass =
    liveConfig.announcementTone === 'rose'
      ? 'border-rose-400/70 bg-rose-950/82 text-rose-100'
      : liveConfig.announcementTone === 'emerald'
      ? 'border-emerald-400/70 bg-emerald-950/82 text-emerald-100'
      : liveConfig.announcementTone === 'sky'
      ? 'border-sky-400/70 bg-sky-950/82 text-sky-100'
      : 'border-amber-300/60 bg-slate-950/78 text-amber-200';
  const bannerIconClass =
    liveConfig.announcementTone === 'rose'
      ? 'text-rose-300'
      : liveConfig.announcementTone === 'emerald'
      ? 'text-emerald-300'
      : liveConfig.announcementTone === 'sky'
      ? 'text-sky-300'
      : 'text-amber-300';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 py-6 sm:py-9">
      {/* Top-right compact arcade Account, BGM & Ranking dock */}
      <div className="pointer-events-auto flex w-full max-w-5xl flex-wrap items-center justify-end gap-2">
        {creatorUnlocked && (
          <span className="mr-auto rounded-lg border border-emerald-400/45 bg-emerald-950/75 px-2.5 py-1 text-[11px] font-bold text-emerald-300 backdrop-blur-sm">
            제작자 모드 ON
          </span>
        )}
        <button
          type="button"
          onClick={onToggleBgmMute}
          aria-label={bgmMuted ? '배경음악 켜기' : '배경음악 끄기'}
          title={bgmMuted ? '배경음악 켜기' : '배경음악 끄기'}
          className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-b-4 border-b-slate-950 shadow-md backdrop-blur-sm transition active:translate-y-0.5 active:border-b-2 ${
            bgmMuted
              ? 'border-slate-500/35 bg-slate-900/80 text-slate-400'
              : 'border-amber-200/45 bg-slate-900/80 text-amber-200 hover:bg-slate-800/90'
          }`}
        >
          <Music className="h-4 w-4" />
          {bgmMuted && (
            <span className="absolute h-0.5 w-6 -rotate-45 rounded-full bg-rose-400" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenTutorial}
          className="font-display inline-flex items-center gap-1.5 rounded-xl border-2 border-sky-200/45 border-b-4 border-b-slate-950 bg-slate-900/80 px-3 py-1.5 text-xs text-sky-200 shadow-md backdrop-blur-sm transition hover:bg-slate-800/90 active:translate-y-0.5 active:border-b-2 sm:text-sm"
        >
          <HelpCircle className="h-4 w-4" />
          <span>튜토리얼</span>
        </button>
        <button
          type="button"
          onClick={onOpenRanking}
          className="font-display inline-flex items-center gap-1.5 rounded-xl border-2 border-amber-200/45 border-b-4 border-b-slate-950 bg-slate-900/80 px-3 py-1.5 text-xs text-amber-300 shadow-md backdrop-blur-sm transition hover:bg-slate-800/90 active:translate-y-0.5 active:border-b-2 sm:text-sm"
        >
          <Trophy className="h-4 w-4" />
          <span>랭킹표</span>
        </button>
        {currentUser ? (
          <div className="inline-flex items-center gap-1 rounded-xl border-2 border-sky-200/35 border-b-4 border-b-slate-950 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white shadow-md backdrop-blur-sm sm:text-sm">
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1 rounded-lg px-1 py-0.5 transition hover:bg-white/10"
              aria-label="프로필 및 닉네임 설정"
            >
              <User className="h-4 w-4 text-sky-300" />
              <span className="max-w-[96px] truncate font-bold">{currentUser.nickname}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              aria-label="로그아웃"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-1.5 py-0.5 text-[11px] font-bold text-slate-200 transition hover:bg-rose-500/40 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">로그아웃</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="font-display inline-flex items-center gap-1.5 rounded-xl border-2 border-sky-200/45 border-b-4 border-b-blue-950 bg-gradient-to-b from-sky-500/90 to-blue-700/90 px-3 py-1.5 text-xs text-white shadow-md backdrop-blur-sm transition hover:brightness-105 active:translate-y-0.5 active:border-b-2 sm:text-sm"
          >
            <LogIn className="h-4 w-4" />
            <span>로그인</span>
          </button>
        )}
      </div>

      {/* Static Open-Air Commercial Arcade Logo */}
      <div className="-mt-2 flex flex-col items-center text-center sm:mt-0">
        {showAnnouncement && (
          <div
            className={`mb-2.5 flex max-w-md items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-bold shadow-lg backdrop-blur-sm ${bannerToneClass}`}
          >
            <Megaphone className={`h-3.5 w-3.5 shrink-0 ${bannerIconClass}`} />
            <span className="truncate">{liveConfig.announcement}</span>
          </div>
        )}
        <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3.5">
          <KoalaLogo className="h-16 w-16 drop-shadow-[0_6px_12px_rgba(2,6,23,0.48)] sm:h-20 sm:w-20" />
          <h1 className="arcade-logo-text text-5xl tracking-wider sm:text-7xl md:text-[5.25rem] leading-none">
            SKY FALLING
          </h1>
        </div>
        <p className="font-logo arcade-stroke mt-2 text-sm tracking-widest text-sky-100 sm:text-base">
          {TOTAL_ALTITUDE_METERS.toLocaleString()}m 고공 낙하 · 착지 챌린지
        </p>
        {(liveConfig.seasonLabel || hasEventBoost) && (
          <p className="mt-1 text-[11px] font-bold text-amber-300 arcade-stroke">
            {[
              liveConfig.seasonLabel,
              hasEventBoost
                ? `점수 ${liveConfig.scoreMultiplier.toFixed(1)}x · 속도 ${liveConfig.speedMultiplier.toFixed(2)}x`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>

      {/* Bottom Floating Arcade Start Dock (leaves live falling koala wide open in center!) */}
      <div className="pointer-events-auto flex w-full max-w-lg flex-col items-center gap-3.5">
        {/* Beveled Difficulty Buttons */}
        <div className="w-full">
          <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-bold text-white arcade-stroke">
            <span>난이도</span>
            <span className="text-amber-200 tabular-nums">
              {activeDiff.speedLabel} · 최고 {activeDiff.maxSpeedMultiplier.toFixed(2)}x
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="난이도 선택">
            {DIFFICULTY_LIST.map((item) => {
              const selected = item.id === difficulty;
              const isImp = item.id === 'impossible';
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSelectDifficulty(item.id)}
                  className={`font-display whitespace-nowrap rounded-xl border-2 px-2 py-2.5 text-sm transition active:translate-y-0.5 sm:text-base ${
                    selected
                      ? isImp
                        ? 'border-yellow-300 border-b-4 border-b-rose-950 bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_0_18px_rgba(244,63,94,0.65)]'
                        : 'border-amber-200 border-b-4 border-b-sky-950 bg-gradient-to-b from-sky-500 to-blue-700 text-white shadow-[0_0_16px_rgba(56,189,248,0.5)]'
                      : 'border-slate-300/25 border-b-4 border-b-slate-950 bg-slate-900/75 text-slate-200 backdrop-blur-sm hover:bg-slate-800/85'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chunky Primary Arcade Start Button (or Maintenance Lock) */}
        {isMaintenanceBlocked ? (
          <div className="flex w-full max-w-sm flex-col items-center gap-1 rounded-2xl border-2 border-rose-400/60 bg-slate-950/88 px-5 py-3.5 text-center backdrop-blur-md">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-300">
              <Lock className="h-4 w-4" />
              <span>점검 중</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-200">
              {liveConfig.maintenanceMessage}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStart}
            className="font-display inline-flex min-h-14 w-full max-w-xs items-center justify-center gap-2.5 rounded-2xl border-2 border-yellow-200 border-b-[6px] border-b-orange-900 bg-gradient-to-b from-amber-300 via-orange-500 to-orange-600 px-10 py-3 text-2xl tracking-wider text-white shadow-[0_10px_24px_rgba(2,6,23,0.55)] transition hover:brightness-105 active:translate-y-1 active:border-b-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-200"
          >
            <Play className="h-6 w-6 fill-current drop-shadow" />
            <span className="arcade-stroke">게임 시작</span>
          </button>
        )}

        {/* Quiet best record & control hint */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-white/90 arcade-stroke">
          <span>양옆 이동: ← → / A D / 터치 드래그</span>
          {bestScore > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-amber-300">
                BEST {bestScore.toLocaleString()}
              </span>
            </>
          )}
        </div>

        {/* Sleek dark translucent item legend strip */}
        <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl border border-white/15 bg-slate-950/62 px-3.5 py-2 text-[11px] font-bold text-slate-100 backdrop-blur-md">
          <div className="flex items-center gap-1">
            <MeteorIcon />
            <span className="text-rose-300">-1</span>
          </div>
          <div className="flex items-center gap-1">
            <BananaIcon />
            <span className="text-yellow-200">미끄러짐</span>
          </div>
          <div className="flex items-center gap-1">
            <HeartIcon />
            <span className="text-rose-300">+1</span>
          </div>
          <div className="flex items-center gap-1">
            <SuperSIcon />
            <span className="text-amber-300">슈퍼 코알라 7초</span>
          </div>
          <div className="flex items-center gap-1">
            <RockIcon />
            <span className="text-emerald-300">착지</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export function PauseOverlay({ onResume, onRestart, onHome }: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/55 px-4 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-3xl border-2 border-amber-200/40 bg-gradient-to-b from-slate-800/96 to-slate-950/98 p-6 text-center shadow-[0_10px_0_rgba(2,6,23,0.75)]">
        <h2 className="font-logo text-3xl tracking-wider text-amber-300 arcade-stroke">
          PAUSED
        </h2>
        <p className="mt-0.5 text-xs font-semibold text-slate-400">일시 정지</p>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="font-display inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-yellow-200 border-b-4 border-b-orange-900 bg-gradient-to-b from-amber-400 to-orange-600 px-5 py-2.5 text-lg text-white transition active:translate-y-0.5 active:border-b-2"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>계속하기</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="font-display inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-slate-400/30 border-b-4 border-b-slate-950 bg-slate-700 px-5 py-2 text-base text-white transition hover:bg-slate-600 active:translate-y-0.5 active:border-b-2"
          >
            <RotateCcw className="h-4 w-4" />
            <span>다시 시작</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="inline-flex min-h-10 items-center justify-center rounded-xl px-5 py-2 text-sm font-bold text-slate-400 transition hover:text-white"
          >
            메인 화면으로
          </button>
        </div>
      </div>
    </div>
  );
}

interface ClearOverlayProps {
  hud: GameHudSnapshot;
  currentUser: AuthUser | null;
  savedToRanking: boolean;
  onRestart: () => void;
  onHome: () => void;
  onOpenRanking: () => void;
  onOpenAuthAndSave: () => void;
}

export function ClearOverlay({
  hud,
  currentUser,
  savedToRanking,
  onRestart,
  onHome,
  onOpenRanking,
  onOpenAuthAndSave,
}: ClearOverlayProps) {
  const isPerfect = hud.landingAccuracy === 'perfect';
  const diffLabel = DIFFICULTIES[hud.difficulty].label;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center px-4 pb-6 sm:pb-10">
      <div className="pointer-events-auto w-full max-w-md rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-slate-800/95 to-slate-950/98 px-6 py-5 text-center shadow-[0_10px_0_rgba(2,6,23,0.75)] backdrop-blur-md">
        <div className="flex items-center justify-center gap-2 text-amber-300">
          <Trophy className="h-5 w-5" />
          <span className="font-logo text-sm tracking-widest">
            {isPerfect ? 'PERFECT LANDING' : 'STAGE CLEAR'}
          </span>
        </div>
        <h2 className="font-display arcade-stroke mt-1 text-3xl text-white">
          {isPerfect ? '완벽한 착지!' : '안전 착지!'}
        </h2>
        <p className="mt-0.5 text-xs font-semibold text-sky-300">
          {TOTAL_ALTITUDE_METERS.toLocaleString()}m 완주 · 난이도 {diffLabel}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-left">
          <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400">SCORE</div>
            <div className="font-logo text-xl tabular-nums text-amber-300">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400">BEST ({diffLabel})</div>
            <div className="font-logo text-xl tabular-nums text-white">
              {hud.bestScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400">TIME · 보너스</div>
            <div className="text-sm font-bold tabular-nums text-emerald-300">
              {formatDuration(hud.elapsedSeconds)} · +{hud.landingBonus.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400">목숨 · 운석 파괴</div>
            <div className="text-sm font-bold tabular-nums text-rose-300">
              {hud.lives}개 · {hud.meteorsSmashed}개
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="font-display inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-yellow-200 border-b-4 border-b-orange-900 bg-gradient-to-b from-amber-400 to-orange-600 px-6 py-2.5 text-lg text-white transition active:translate-y-0.5 active:border-b-2"
          >
            <RotateCcw className="h-5 w-5" />
            <span>다시 도전</span>
          </button>
          <button
            type="button"
            onClick={onOpenRanking}
            className="font-display inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-300/45 border-b-4 border-b-slate-950 bg-slate-700 px-5 py-2.5 text-base text-amber-200 transition hover:bg-slate-600 active:translate-y-0.5 active:border-b-2"
          >
            <Trophy className="h-4 w-4" />
            <span>랭킹</span>
          </button>
          <button
            type="button"
            onClick={onHome}
            className="font-display inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-slate-400/30 border-b-4 border-b-slate-950 bg-slate-700 px-4 py-2.5 text-sm text-white transition hover:bg-slate-600 active:translate-y-0.5 active:border-b-2"
          >
            처음
          </button>
        </div>
        <div className="mt-2.5 text-xs font-semibold">
          {hud.sandboxUsed ? (
            <span className="text-teal-300">
              테스트 모드 기록은 랭킹에 저장되지 않습니다.
            </span>
          ) : currentUser ? (
            <span className="text-emerald-300">
              {savedToRanking
                ? `${currentUser.nickname}님의 기록이 랭킹표에 저장되었습니다.`
                : ''}
            </span>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthAndSave}
              className="text-sky-300 underline decoration-sky-300/60 underline-offset-2 transition hover:text-sky-200"
            >
              Google 로그인하고 공유 랭킹표에 기록 남기기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface GameOverOverlayProps {
  hud: GameHudSnapshot;
  currentUser: AuthUser | null;
  savedToRanking: boolean;
  onRestart: () => void;
  onHome: () => void;
  onOpenRanking: () => void;
  onOpenAuthAndSave: () => void;
}

export function GameOverOverlay({
  hud,
  currentUser,
  savedToRanking,
  onRestart,
  onHome,
  onOpenRanking,
  onOpenAuthAndSave,
}: GameOverOverlayProps) {
  const diffLabel = DIFFICULTIES[hud.difficulty].label;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border-2 border-rose-400/60 bg-gradient-to-b from-slate-800/96 to-slate-950/98 px-6 py-6 text-center shadow-[0_10px_0_rgba(2,6,23,0.78)]">
        <p className="font-logo text-xs tracking-widest text-rose-400">
          GAME OVER · {diffLabel}
        </p>
        <h2 className="font-display arcade-stroke mt-1 text-3xl text-white">
          도전 실패
        </h2>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-left">
          <div className="col-span-2 flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/65 px-3.5 py-2.5">
            <span className="text-xs font-bold text-slate-400">남은 고도</span>
            <span className="font-logo text-lg tabular-nums text-sky-300">
              {hud.altitude.toLocaleString()}m
            </span>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400">SCORE</div>
            <div className="font-logo text-xl tabular-nums text-amber-300">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400">BEST ({diffLabel})</div>
            <div className="font-logo text-xl tabular-nums text-white">
              {hud.bestScore.toLocaleString()}
            </div>
          </div>
          <div className="col-span-2 flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/65 px-3.5 py-2 text-xs font-semibold text-slate-300">
            <span>운석 파괴 / 획득 하트</span>
            <span className="tabular-nums text-amber-200">
              {hud.meteorsSmashed}개 · {hud.heartsCollected}개
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="font-display inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-yellow-200 border-b-4 border-b-orange-900 bg-gradient-to-b from-amber-400 to-orange-600 px-5 py-3 text-lg text-white transition active:translate-y-0.5 active:border-b-2"
            >
              <RotateCcw className="h-5 w-5" />
              <span>다시 도전</span>
            </button>
            <button
              type="button"
              onClick={onOpenRanking}
              className="font-display inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-300/45 border-b-4 border-b-slate-950 bg-slate-700 px-4 py-3 text-sm text-amber-200 transition hover:bg-slate-600 active:translate-y-0.5 active:border-b-2"
            >
              <Trophy className="h-4 w-4" />
              <span>랭킹</span>
            </button>
          </div>
          {hud.sandboxUsed ? (
            <p className="text-[11px] font-semibold text-teal-300">
              테스트 모드 기록은 랭킹에 저장되지 않습니다.
            </p>
          ) : currentUser ? (
            savedToRanking && (
              <p className="text-[11px] font-semibold text-emerald-300">
                {currentUser.nickname}님의 기록이 랭킹표에 저장되었습니다.
              </p>
            )
          ) : (
            <button
              type="button"
              onClick={onOpenAuthAndSave}
              className="text-xs font-semibold text-sky-300 underline decoration-sky-300/60 underline-offset-2 transition hover:text-sky-200"
            >
              Google 로그인하고 공유 랭킹표에 기록 남기기
            </button>
          )}
          <button
            type="button"
            onClick={onHome}
            className="inline-flex min-h-10 items-center justify-center rounded-xl px-5 py-2 text-sm font-bold text-slate-400 transition hover:text-white"
          >
            난이도 선택 화면
          </button>
        </div>
      </div>
    </div>
  );
}
