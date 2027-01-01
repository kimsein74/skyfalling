import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CreatorModal } from './components/CreatorModal';
import { GameHud } from './components/GameHud';
import {
  ClearOverlay,
  GameOverOverlay,
  PauseOverlay,
  TitleOverlay,
} from './components/Overlays';
import { RankingModal } from './components/RankingModal';
import { TutorialModal } from './components/TutorialModal';
import {
  AuthUser,
  fetchUserBestScores,
  logoutAccount,
  recordRankingEntry,
  subscribeToAuth,
} from './game/accountStore';
import {
  DEFAULT_LIVE_CONFIG,
  GameLiveConfig,
  subscribeLiveGameConfig,
} from './game/adminStore';
import { KoalaGameEngine } from './game/engine';
import { sound } from './game/sound';
import { DifficultyId, GameHudSnapshot, TOTAL_ALTITUDE_METERS } from './game/types';

const INITIAL_HUD: GameHudSnapshot = {
  state: 'TITLE_MENU',
  difficulty: 'normal',
  lives: 3,
  maxLives: 3,
  score: 0,
  bestScore: 0,
  altitude: TOTAL_ALTITUDE_METERS,
  totalAltitude: TOTAL_ALTITUDE_METERS,
  speedMultiplier: 1.0,
  superTimeRemaining: 0,
  meteorsSmashed: 0,
  elapsedSeconds: 0,
  dodgedCount: 0,
  heartsCollected: 0,
  bananaSlips: 0,
  meteorHits: 0,
  landingAccuracy: null,
  landingBonus: 0,
  isSpinning: false,
  muted: false,
  bgmMuted: false,
  lifePulseKey: 0,
  lastLifeDelta: 0,
  godMode: false,
  sandboxUsed: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KoalaGameEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 768
    );
  });
  const [pressedLeft, setPressedLeft] = useState(false);
  const [pressedRight, setPressedRight] = useState(false);
  const leftPointersRef = useRef<Set<number>>(new Set());
  const rightPointersRef = useRef<Set<number>>(new Set());
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudBestScores, setCloudBestScores] = useState<Record<DifficultyId, number>>({
    easy: 0,
    normal: 0,
    hard: 0,
    impossible: 0,
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authSavePendingRun, setAuthSavePendingRun] = useState(false);
  const [rankingModalOpen, setRankingModalOpen] = useState(false);
  const [tutorialModalOpen, setTutorialModalOpen] = useState(false);
  const [savedToRanking, setSavedToRanking] = useState(false);
  const lastSavedRunKeyRef = useRef<string | null>(null);
  const [liveConfig, setLiveConfig] = useState<GameLiveConfig>(DEFAULT_LIVE_CONFIG);
  const [creatorModalOpen, setCreatorModalOpen] = useState(false);
  const [creatorUnlocked, setCreatorUnlocked] = useState(false);
  const creatorTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });
  const hudRef = useRef<GameHudSnapshot>(INITIAL_HUD);
  hudRef.current = hud;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new KoalaGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    const handleResize = () => {
      engine.resize(window.innerWidth, window.innerHeight);
      setIsTouchDevice(
        window.matchMedia('(pointer: coarse)').matches ||
          navigator.maxTouchPoints > 0 ||
          window.innerWidth < 768
      );
    };
    window.addEventListener('resize', handleResize);

    // Strictly left/right movement only (no slow-fall or fast-dive)
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Secret creator shortcut: Ctrl + Shift + K (works even from title screen)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        sound.unlock();
        sound.playClick();
        setCreatorModalOpen(true);
        return;
      }
      if (isTypingTarget(e.target)) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
      }
      sound.unlock();
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') engine.setInput({ left: true });
      else if (key === 'arrowright' || key === 'd') engine.setInput({ right: true });
      else if (key === 'p' || key === 'escape') engine.togglePause();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') engine.setInput({ left: false });
      else if (key === 'arrowright' || key === 'd') engine.setInput({ right: false });
    };

    const handleBlur = () => {
      leftPointersRef.current.clear();
      rightPointersRef.current.clear();
      setPressedLeft(false);
      setPressedRight(false);
      engine.setInput({
        left: false,
        right: false,
        pointerActive: false,
        pointerTargetX: null,
      });
    };

    const handleSecurityKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      const isF12 = e.key === 'F12' || e.keyCode === 123;
      const isDevShortcut =
        ctrlOrMeta &&
        (e.shiftKey || e.altKey) &&
        (k === 'i' || k === 'j' || k === 'c');
      const isViewSource = ctrlOrMeta && !e.shiftKey && !e.altKey && k === 'u';
      if (isF12 || isDevShortcut || isViewSource) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
    };

    window.addEventListener('keydown', handleSecurityKeyDown, true);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleSecurityKeyDown, true);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Reset pressed touch buttons when leaving active play
  useEffect(() => {
    if (hud.state !== 'PLAYING') {
      leftPointersRef.current.clear();
      rightPointersRef.current.clear();
      setPressedLeft(false);
      setPressedRight(false);
      engineRef.current?.setInput({ left: false, right: false });
    }
  }, [hud.state]);

  const handleDirDown = (
    dir: 'left' | 'right',
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    sound.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture errors on unsupported browsers
    }
    if (dir === 'left') {
      leftPointersRef.current.add(e.pointerId);
      setPressedLeft(true);
      engineRef.current?.setInput({ left: true, pointerActive: false, pointerTargetX: null });
    } else {
      rightPointersRef.current.add(e.pointerId);
      setPressedRight(true);
      engineRef.current?.setInput({ right: true, pointerActive: false, pointerTargetX: null });
    }
  };

  const handleDirUp = (
    dir: 'left' | 'right',
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (dir === 'left') {
      leftPointersRef.current.delete(e.pointerId);
      if (leftPointersRef.current.size === 0) {
        setPressedLeft(false);
        engineRef.current?.setInput({ left: false });
      }
    } else {
      rightPointersRef.current.delete(e.pointerId);
      if (rightPointersRef.current.size === 0) {
        setPressedRight(false);
        engineRef.current?.setInput({ right: false });
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.state !== 'PLAYING') return;
    sound.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    engineRef.current?.setInput({
      pointerActive: true,
      pointerTargetX: e.clientX,
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!e.buttons && e.pointerType === 'mouse') return;
    if (hud.state !== 'PLAYING') return;
    engineRef.current?.setInput({
      pointerActive: true,
      pointerTargetX: e.clientX,
    });
  };

  const handleCanvasPointerUp = () => {
    engineRef.current?.setInput({
      pointerActive: false,
      pointerTargetX: null,
    });
  };

  // Subscribe to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        const scores = await fetchUserBestScores(user.uid);
        setCloudBestScores(scores);
      } else {
        setCloudBestScores({ easy: 0, normal: 0, hard: 0, impossible: 0 });
        setCreatorUnlocked(false);
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to creator live game config (announcement, maintenance, event multipliers)
  useEffect(() => {
    const unsubscribe = subscribeLiveGameConfig((cfg) => {
      setLiveConfig(cfg);
      engineRef.current?.setEventMultipliers(
        cfg.scoreMultiplier,
        cfg.speedMultiplier,
        cfg.meteorRateMultiplier,
        cfg.heartRateMultiplier,
        cfg.superRateMultiplier,
        cfg.rockWidthMultiplier
      );
    });
    return unsubscribe;
  }, []);

  // Unlock audio & start title BGM smoothly on first user interaction
  useEffect(() => {
    const unlockOnce = () => {
      const h = hudRef.current;
      sound.unlock();
      sound.syncMusic(h.state, h.difficulty, h.superTimeRemaining > 0, h.speedMultiplier);
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
    };
  }, []);

  // Auto-save finished runs into the shared Firestore leaderboard when signed in
  useEffect(() => {
    if (!authReady) return;
    if (hud.state === 'PLAYING' || hud.state === 'TITLE_MENU') {
      lastSavedRunKeyRef.current = null;
      setSavedToRanking(false);
      return;
    }
    if (!currentUser) return;
    if (hud.state !== 'CLEAR' && hud.state !== 'GAME_OVER') return;
    if (hud.sandboxUsed) return;

    const runKey = `${hud.state}_${hud.difficulty}_${hud.score}_${Math.round(hud.elapsedSeconds * 10)}`;
    if (lastSavedRunKeyRef.current === runKey) return;
    lastSavedRunKeyRef.current = runKey;

    void recordRankingEntry({
      user: currentUser,
      difficulty: hud.difficulty,
      score: hud.score,
      cleared: hud.state === 'CLEAR',
      altitude: hud.altitude,
      elapsedSeconds: hud.elapsedSeconds,
      meteorsSmashed: hud.meteorsSmashed,
    })
      .then((res) => {
        if (res.saved) {
          setSavedToRanking(true);
          if (res.isNewPersonalBest) {
            setCloudBestScores((prev) => ({
              ...prev,
              [hud.difficulty]: Math.max(prev[hud.difficulty], Math.floor(hud.score)),
            }));
          }
        }
      })
      .catch(() => {
        setSavedToRanking(false);
      });
  }, [
    authReady,
    hud.state,
    hud.difficulty,
    hud.score,
    hud.altitude,
    hud.elapsedSeconds,
    hud.meteorsSmashed,
    hud.sandboxUsed,
    currentUser,
  ]);

  const displayedBestScore = currentUser
    ? Math.max(cloudBestScores[hud.difficulty] ?? 0, hud.bestScore)
    : hud.bestScore;

  const handleOpenAuth = (savePending: boolean = false) => {
    sound.unlock();
    sound.playClick();
    setAuthSavePendingRun(savePending);
    setAuthModalOpen(true);
  };

  const handleOpenRanking = () => {
    sound.unlock();
    sound.playClick();
    setRankingModalOpen(true);
  };

  const handleOpenTutorial = () => {
    sound.unlock();
    sound.playClick();
    setTutorialModalOpen(true);
  };

  const handleLogout = () => {
    sound.unlock();
    sound.playClick();
    void logoutAccount();
    setCurrentUser(null);
    setSavedToRanking(false);
    setCreatorUnlocked(false);
    setCloudBestScores({ easy: 0, normal: 0, hard: 0, impossible: 0 });
  };

  const handleCreatorCreditTap = () => {
    const now = Date.now();
    if (now - creatorTapRef.current.lastAt > 2000) {
      creatorTapRef.current.count = 0;
    }
    creatorTapRef.current.lastAt = now;
    creatorTapRef.current.count += 1;
    if (creatorTapRef.current.count >= 5) {
      creatorTapRef.current.count = 0;
      sound.unlock();
      sound.playClick();
      setCreatorModalOpen(true);
    }
  };

  const handleAuthSuccess = (user: AuthUser) => {
    const wasLoggedOut = !currentUser;
    setCurrentUser(user);
    if (wasLoggedOut) {
      setAuthModalOpen(false);
      void fetchUserBestScores(user.uid).then(setCloudBestScores);
    }
    if (authSavePendingRun && (hud.state === 'CLEAR' || hud.state === 'GAME_OVER') && !hud.sandboxUsed) {
      const runKey = `${hud.state}_${hud.difficulty}_${hud.score}_${Math.round(hud.elapsedSeconds * 10)}`;
      if (lastSavedRunKeyRef.current !== runKey) {
        lastSavedRunKeyRef.current = runKey;
        void recordRankingEntry({
          user,
          difficulty: hud.difficulty,
          score: hud.score,
          cleared: hud.state === 'CLEAR',
          altitude: hud.altitude,
          elapsedSeconds: hud.elapsedSeconds,
          meteorsSmashed: hud.meteorsSmashed,
        })
          .then((res) => {
            if (res.saved) {
              setSavedToRanking(true);
              if (res.isNewPersonalBest) {
                setCloudBestScores((prev) => ({
                  ...prev,
                  [hud.difficulty]: Math.max(prev[hud.difficulty], Math.floor(hud.score)),
                }));
              }
            }
          })
          .catch(() => {
            setSavedToRanking(false);
          });
      }
    }
    setAuthSavePendingRun(false);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-900">
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="block h-full w-full touch-none"
        aria-label="SKY FALLING 게임 화면"
      />

      {hud.state !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleBgmMute={() => engineRef.current?.toggleBgmMute()}
        />
      )}

      {hud.state === 'TITLE_MENU' && (
        <TitleOverlay
          difficulty={hud.difficulty}
          bestScore={displayedBestScore}
          bgmMuted={hud.bgmMuted}
          currentUser={currentUser}
          liveConfig={liveConfig}
          creatorUnlocked={creatorUnlocked}
          onSelectDifficulty={(id) => engineRef.current?.setDifficulty(id)}
          onStart={() => {
            if (liveConfig.maintenanceMode && !creatorUnlocked) return;
            engineRef.current?.startNewGame();
          }}
          onToggleBgmMute={() => engineRef.current?.toggleBgmMute()}
          onOpenAuth={() => handleOpenAuth(false)}
          onLogout={handleLogout}
          onOpenRanking={handleOpenRanking}
          onOpenTutorial={handleOpenTutorial}
        />
      )}

      {hud.state === 'PAUSED' && (
        <PauseOverlay
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startNewGame()}
          onHome={() => engineRef.current?.returnToTitle()}
        />
      )}

      {hud.state === 'CLEAR' && (
        <ClearOverlay
          hud={{ ...hud, bestScore: displayedBestScore }}
          currentUser={currentUser}
          savedToRanking={savedToRanking}
          onRestart={() => engineRef.current?.startNewGame()}
          onHome={() => engineRef.current?.returnToTitle()}
          onOpenRanking={handleOpenRanking}
          onOpenAuthAndSave={() => handleOpenAuth(true)}
        />
      )}

      {hud.state === 'GAME_OVER' && (
        <GameOverOverlay
          hud={{ ...hud, bestScore: displayedBestScore }}
          currentUser={currentUser}
          savedToRanking={savedToRanking}
          onRestart={() => engineRef.current?.startNewGame()}
          onHome={() => engineRef.current?.returnToTitle()}
          onOpenRanking={handleOpenRanking}
          onOpenAuthAndSave={() => handleOpenAuth(true)}
        />
      )}

      {authModalOpen && (
        <AuthModal
          currentUser={currentUser}
          subtitle={
            authSavePendingRun
              ? 'Google 로그인하면 방금 기록이 실시간 공유 랭킹표에 저장됩니다!'
              : undefined
          }
          onSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          onClose={() => {
            setAuthModalOpen(false);
            setAuthSavePendingRun(false);
          }}
        />
      )}

      {tutorialModalOpen && (
        <TutorialModal
          onClose={() => setTutorialModalOpen(false)}
          onStartGame={
            liveConfig.maintenanceMode && !creatorUnlocked
              ? undefined
              : () => engineRef.current?.startNewGame()
          }
        />
      )}

      {rankingModalOpen && (
        <RankingModal
          initialDifficulty={hud.difficulty}
          currentUser={currentUser}
          seasonLabel={liveConfig.seasonLabel}
          onClose={() => setRankingModalOpen(false)}
          onOpenAuth={() => handleOpenAuth(hud.state === 'CLEAR' || hud.state === 'GAME_OVER')}
        />
      )}

      {creatorModalOpen && (
        <CreatorModal
          currentUser={currentUser}
          liveConfig={liveConfig}
          unlocked={creatorUnlocked}
          sandbox={{
            gameState: hud.state,
            godMode: hud.godMode,
            onToggleGodMode: (enabled) => engineRef.current?.setCreatorGodMode(enabled),
            onTriggerSuper: () => engineRef.current?.triggerCreatorSuper(),
            onRefillLives: () => engineRef.current?.refillCreatorLives(),
            onJumpToRock: () => engineRef.current?.jumpToLandingZone(),
            onSpawnItem: (kind) => engineRef.current?.spawnCreatorObject(kind),
            onQuickStartDifficulty: (diff) => engineRef.current?.startNewGame(diff),
          }}
          onUnlock={() => setCreatorUnlocked(true)}
          onLock={() => {
            setCreatorUnlocked(false);
            engineRef.current?.setCreatorGodMode(false);
          }}
          onRequestLogin={() => {
            setCreatorModalOpen(false);
            handleOpenAuth(false);
          }}
          onClose={() => setCreatorModalOpen(false)}
        />
      )}

      {/* Touch-friendly mobile/tablet steering buttons: strictly left & right only */}
      {hud.state === 'PLAYING' && isTouchDevice && (
        <div
          className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 flex items-end justify-between px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] select-none sm:px-6"
          aria-label="모바일 방향키"
        >
          <button
            type="button"
            aria-label="왼쪽으로 이동"
            aria-pressed={pressedLeft}
            onPointerDown={(e) => handleDirDown('left', e)}
            onPointerUp={(e) => handleDirUp('left', e)}
            onPointerCancel={(e) => handleDirUp('left', e)}
            onLostPointerCapture={(e) => handleDirUp('left', e)}
            onContextMenu={(e) => e.preventDefault()}
            className={`pointer-events-auto flex h-[4.5rem] w-24 touch-none select-none items-center justify-center rounded-2xl border-2 text-white shadow-xl backdrop-blur-sm transition-transform sm:h-20 sm:w-28 ${
              pressedLeft
                ? 'translate-y-1 border-amber-300 border-b-2 border-b-amber-900 bg-gradient-to-b from-amber-500/90 to-orange-700/90 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                : 'border-slate-200/40 border-b-[6px] border-b-slate-950 bg-gradient-to-b from-slate-700/82 to-slate-900/88'
            }`}
          >
            <ChevronLeft className="h-10 w-10 stroke-[2.75]" />
          </button>

          <button
            type="button"
            aria-label="오른쪽으로 이동"
            aria-pressed={pressedRight}
            onPointerDown={(e) => handleDirDown('right', e)}
            onPointerUp={(e) => handleDirUp('right', e)}
            onPointerCancel={(e) => handleDirUp('right', e)}
            onLostPointerCapture={(e) => handleDirUp('right', e)}
            onContextMenu={(e) => e.preventDefault()}
            className={`pointer-events-auto flex h-[4.5rem] w-24 touch-none select-none items-center justify-center rounded-2xl border-2 text-white shadow-xl backdrop-blur-sm transition-transform sm:h-20 sm:w-28 ${
              pressedRight
                ? 'translate-y-1 border-amber-300 border-b-2 border-b-amber-900 bg-gradient-to-b from-amber-500/90 to-orange-700/90 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                : 'border-slate-200/40 border-b-[6px] border-b-slate-950 bg-gradient-to-b from-slate-700/82 to-slate-900/88'
            }`}
          >
            <ChevronRight className="h-10 w-10 stroke-[2.75]" />
          </button>
        </div>
      )}

      {/* Subtle corner creator credit (tap 5 times to open creator operations mode) */}
      <button
        type="button"
        onClick={handleCreatorCreditTap}
        aria-label="made by ksi"
        className={`fixed z-30 cursor-default bg-transparent text-[11px] font-semibold tracking-wider text-white/70 arcade-stroke select-none ${
          hud.state === 'PLAYING' && isTouchDevice
            ? 'bottom-2 left-1/2 -translate-x-1/2'
            : 'bottom-2.5 right-3.5 sm:bottom-3 sm:right-4'
        }`}
      >
        made by ksi
      </button>
    </main>
  );
}
