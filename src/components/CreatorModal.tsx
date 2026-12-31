import {
  Check,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Megaphone,
  ShieldCheck,
  Trash2,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { AuthUser, RankingEntry, subscribeRankings } from '../game/accountStore';
import {
  ANNOUNCEMENT_MAX,
  CreatorAccessStatus,
  GameLiveConfig,
  MAINTENANCE_MSG_MAX,
  SECRET_CODE_MAX,
  SECRET_CODE_MIN,
  checkCreatorSecretStatus,
  deleteRankingEntryByAdmin,
  saveCreatorSecretCode,
  saveLiveGameConfig,
  verifyCreatorSecretCode,
} from '../game/adminStore';
import { sound } from '../game/sound';
import { DIFFICULTY_LIST, DifficultyId } from '../game/types';

interface CreatorModalProps {
  currentUser: AuthUser | null;
  liveConfig: GameLiveConfig;
  unlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onRequestLogin: () => void;
  onClose: () => void;
}

type CreatorTab = 'ops' | 'rankings' | 'security';

export function CreatorModal({
  currentUser,
  liveConfig,
  unlocked,
  onUnlock,
  onLock,
  onRequestLogin,
  onClose,
}: CreatorModalProps) {
  const [status, setStatus] = useState<CreatorAccessStatus | 'loading'>('loading');
  const [tab, setTab] = useState<CreatorTab>('ops');

  // Secret code login / initial setup
  const [codeInput, setCodeInput] = useState('');
  const [newCode, setNewCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Live config editor
  const [draft, setDraft] = useState<GameLiveConfig>(liveConfig);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');

  // Ranking moderation
  const [rankDiff, setRankDiff] = useState<DifficultyId>('normal');
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [loadingRankings, setLoadingRankings] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setDraft(liveConfig);
  }, [liveConfig]);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setAuthMsg('');
    if (!currentUser) {
      setStatus('unauthenticated');
      return;
    }
    void checkCreatorSecretStatus().then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!unlocked || tab !== 'rankings') return;
    setLoadingRankings(true);
    setConfirmDeleteId(null);
    const unsubscribe = subscribeRankings(
      rankDiff,
      (entries) => {
        setRankings(entries);
        setLoadingRankings(false);
      },
      () => {
        setLoadingRankings(false);
      }
    );
    return unsubscribe;
  }, [unlocked, tab, rankDiff]);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    sound.unlock();
    setAuthMsg('');
    setAuthBusy(true);
    const ok = await verifyCreatorSecretCode(codeInput);
    setAuthBusy(false);
    if (ok) {
      sound.playAdminUnlock();
      setCodeInput('');
      onUnlock();
    } else {
      sound.playAdminDeny();
      setAuthMsg('비밀코드가 올바르지 않습니다.');
    }
  };

  const handleSetupOrRotate = async (e: FormEvent, isInitial: boolean) => {
    e.preventDefault();
    sound.unlock();
    setAuthMsg('');
    if (newCode.trim() !== confirmCode.trim()) {
      sound.playAdminDeny();
      setAuthMsg('두 비밀코드가 일치하지 않습니다.');
      return;
    }
    setAuthBusy(true);
    const res = await saveCreatorSecretCode(newCode);
    setAuthBusy(false);
    if (!res.ok) {
      sound.playAdminDeny();
      setAuthMsg(res.error ?? '비밀코드 저장에 실패했습니다.');
      return;
    }
    sound.playAdminUnlock();
    setNewCode('');
    setConfirmCode('');
    if (isInitial) {
      setStatus('configured');
      onUnlock();
    } else {
      setAuthMsg('비밀코드가 안전하게 변경되었습니다.');
    }
  };

  const handleSaveConfig = async () => {
    sound.unlock();
    setSaving(true);
    setSaveNotice('');
    try {
      await saveLiveGameConfig(draft);
      sound.playAdminUnlock();
      setSaveNotice('전체 게임에 즉시 반영되었습니다.');
      window.setTimeout(() => setSaveNotice(''), 2500);
    } catch {
      sound.playAdminDeny();
      setSaveNotice('저장에 실패했습니다. 권한을 확인해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRank = async (id: string) => {
    sound.unlock();
    setDeletingId(id);
    try {
      await deleteRankingEntryByAdmin(id);
      sound.playClick();
      setConfirmDeleteId(null);
    } catch {
      sound.playAdminDeny();
    } finally {
      setDeletingId(null);
    }
  };

  const showConsole = unlocked && (status === 'configured' || status === 'needs_setup');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/76 px-4 py-6 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="제작자 운영 패널"
    >
      <div className="relative flex max-h-[88dvh] w-full max-w-lg flex-col rounded-3xl border-2 border-emerald-400/55 bg-gradient-to-b from-slate-800/97 to-slate-950/98 p-5 shadow-[0_14px_0_rgba(2,6,23,0.85)] sm:p-6">
        <button
          type="button"
          onClick={() => {
            sound.unlock();
            sound.playClick();
            onClose();
          }}
          aria-label="닫기"
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900/80 text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="h-6 w-6" />
          <h2 className="font-display text-xl tracking-wide text-white sm:text-2xl">
            제작자 운영 모드
          </h2>
        </div>
        <p className="mt-0.5 text-xs font-semibold text-slate-400">
          SKY FALLING · 실시간 게임 운영 및 관리
        </p>

        {/* Body */}
        {status === 'loading' ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-300">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-300" />
            <p className="mt-2.5 text-xs font-semibold">권한 확인 중...</p>
          </div>
        ) : status === 'unauthenticated' ? (
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-white/10 bg-slate-950/60 px-5 py-8 text-center">
            <Lock className="h-9 w-9 text-amber-300" />
            <p className="mt-3 text-sm font-bold text-white">
              제작자 Google 계정으로 로그인해 주세요.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              보안을 위해 인증된 제작자 계정과 비밀코드가 모두 필요합니다.
            </p>
            <button
              type="button"
              onClick={() => {
                sound.unlock();
                sound.playClick();
                onRequestLogin();
              }}
              className="font-display mt-5 inline-flex items-center gap-2 rounded-2xl border-2 border-sky-200/50 border-b-4 border-b-blue-950 bg-gradient-to-b from-sky-500 to-blue-700 px-6 py-2.5 text-base text-white transition active:translate-y-0.5 active:border-b-2"
            >
              <LogIn className="h-4 w-4" />
              <span>Google 로그인</span>
            </button>
          </div>
        ) : status === 'unauthorized' ? (
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-rose-400/25 bg-rose-950/25 px-5 py-8 text-center">
            <Lock className="h-9 w-9 text-rose-400" />
            <p className="mt-3 text-sm font-bold text-rose-200">
              제작자 권한이 없는 계정입니다.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              제작자로 등록된 계정으로 다시 로그인해 주세요.
            </p>
          </div>
        ) : !showConsole && status === 'needs_setup' ? (
          <form
            onSubmit={(e) => void handleSetupOrRotate(e, true)}
            className="mt-5 space-y-3 rounded-2xl border border-emerald-400/25 bg-slate-950/65 p-4"
          >
            <div className="flex items-center gap-2 text-emerald-300">
              <KeyRound className="h-5 w-5" />
              <span className="text-sm font-bold">제작자 비밀코드 최초 설정</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              입력하신 비밀코드는 암호화(SHA-256)되어 서버에 안전하게 저장되며, 이후 운영 패널을 열 때 사용됩니다.
            </p>
            <input
              type="password"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder={`새 비밀코드 (${SECRET_CODE_MIN}~${SECRET_CODE_MAX}자)`}
              maxLength={SECRET_CODE_MAX}
              autoFocus
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400"
            />
            <input
              type="password"
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value)}
              placeholder="비밀코드 다시 입력"
              maxLength={SECRET_CODE_MAX}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400"
            />
            {authMsg && <p className="text-xs font-semibold text-rose-300">{authMsg}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200/70 border-b-4 border-b-emerald-950 bg-gradient-to-b from-emerald-500 to-teal-700 px-5 py-2.5 text-base text-white transition active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
            >
              {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              <span>비밀코드 저장하고 열기</span>
            </button>
          </form>
        ) : !showConsole ? (
          <form
            onSubmit={(e) => void handleVerify(e)}
            className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-slate-950/65 p-4"
          >
            <div className="flex items-center gap-2 text-amber-300">
              <KeyRound className="h-5 w-5" />
              <span className="text-sm font-bold">제작자 비밀코드 입력</span>
            </div>
            <input
              type="password"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="비밀코드 입력"
              maxLength={SECRET_CODE_MAX}
              autoFocus
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-400"
            />
            {authMsg && <p className="text-xs font-semibold text-rose-300">{authMsg}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="font-display inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-amber-200/70 border-b-4 border-b-orange-950 bg-gradient-to-b from-amber-400 to-orange-600 px-5 py-2.5 text-base text-white transition active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
            >
              {authBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              <span>잠금 해제</span>
            </button>
          </form>
        ) : (
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            {/* Console Tabs */}
            <div className="grid grid-cols-3 gap-1.5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'ops'}
                onClick={() => {
                  sound.playClick();
                  setTab('ops');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${
                  tab === 'ops'
                    ? 'border-emerald-300 bg-emerald-600/35 text-emerald-100'
                    : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>운영 설정</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'rankings'}
                onClick={() => {
                  sound.playClick();
                  setTab('rankings');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${
                  tab === 'rankings'
                    ? 'border-amber-300 bg-amber-600/35 text-amber-100'
                    : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>랭킹 관리</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'security'}
                onClick={() => {
                  sound.playClick();
                  setTab('security');
                  setAuthMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${
                  tab === 'security'
                    ? 'border-sky-300 bg-sky-600/35 text-sky-100'
                    : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>비밀코드</span>
              </button>
            </div>

            {tab === 'ops' && (
              <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
                {/* Announcement */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
                      <Megaphone className="h-4 w-4" />
                      공지 배너
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({ ...d, announcementEnabled: !d.announcementEnabled }))
                      }
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        draft.announcementEnabled
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {draft.announcementEnabled ? '켜짐' : '꺼짐'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draft.announcement}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        announcement: e.target.value.slice(0, ANNOUNCEMENT_MAX),
                      }))
                    }
                    placeholder="메인 화면 상단에 띄울 공지 문구"
                    maxLength={ANNOUNCEMENT_MAX}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-400"
                  />
                </div>

                {/* Maintenance */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300">
                      <Lock className="h-4 w-4" />
                      점검 모드 (제작자는 우회 플레이 가능)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({ ...d, maintenanceMode: !d.maintenanceMode }))
                      }
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        draft.maintenanceMode
                          ? 'bg-rose-500 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {draft.maintenanceMode ? '점검 중' : '운영 중'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draft.maintenanceMessage}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        maintenanceMessage: e.target.value.slice(0, MAINTENANCE_MSG_MAX),
                      }))
                    }
                    placeholder="점검 중 안내 문구"
                    maxLength={MAINTENANCE_MSG_MAX}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-rose-400"
                  />
                </div>

                {/* Live Event Multipliers */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-sky-200">이벤트 점수 배수</span>
                      <span className="font-logo text-amber-300 tabular-nums">
                        {draft.scoreMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={3}
                      step={0.1}
                      value={draft.scoreMultiplier}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, scoreMultiplier: Number(e.target.value) }))
                      }
                      className="mt-1.5 w-full accent-amber-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-sky-200">전체 낙하 속도 배수</span>
                      <span className="font-logo text-cyan-300 tabular-nums">
                        {draft.speedMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.4}
                      step={0.05}
                      value={draft.speedMultiplier}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, speedMultiplier: Number(e.target.value) }))
                      }
                      className="mt-1.5 w-full accent-cyan-400"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveConfig()}
                    className="font-display inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200/70 border-b-4 border-b-emerald-950 bg-gradient-to-b from-emerald-500 to-teal-700 px-5 py-2.5 text-base text-white transition active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    <span>실시간 반영 저장</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onLock();
                    }}
                    className="rounded-2xl border-2 border-white/15 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
                  >
                    잠금
                  </button>
                </div>
                {saveNotice && (
                  <p className="text-center text-xs font-bold text-emerald-300">{saveNotice}</p>
                )}
              </div>
            )}

            {tab === 'rankings' && (
              <div className="mt-3 flex min-h-0 flex-1 flex-col">
                <div className="grid grid-cols-4 gap-1.5">
                  {DIFFICULTY_LIST.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setRankDiff(item.id);
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-bold transition ${
                        rankDiff === item.id
                          ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                          : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/65">
                  {loadingRankings ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
                    </div>
                  ) : rankings.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      등록된 기록이 없습니다.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {rankings.map((entry, idx) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="w-5 text-center font-logo text-slate-400">
                              {idx + 1}
                            </span>
                            <span className="truncate font-bold text-white">{entry.nickname}</span>
                            <span className="font-logo tabular-nums text-amber-300">
                              {entry.score.toLocaleString()}
                            </span>
                          </div>
                          {confirmDeleteId === entry.id ? (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === entry.id}
                                onClick={() => void handleDeleteRank(entry.id)}
                                className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                              >
                                {deletingId === entry.id ? '...' : '삭제 확인'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg bg-slate-700 px-2 py-1 text-[11px] font-bold text-slate-200"
                              >
                                취소
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setConfirmDeleteId(entry.id);
                              }}
                              aria-label={`${entry.nickname} 기록 삭제`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/15 text-rose-300 transition hover:bg-rose-500/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'security' && (
              <form
                onSubmit={(e) => void handleSetupOrRotate(e, false)}
                className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-slate-950/65 p-4"
              >
                <p className="text-xs leading-relaxed text-slate-300">
                  새로운 제작자 비밀코드로 변경할 수 있습니다. (SHA-256 해시로 안전 저장)
                </p>
                <input
                  type="password"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder={`새 비밀코드 (${SECRET_CODE_MIN}~${SECRET_CODE_MAX}자)`}
                  maxLength={SECRET_CODE_MAX}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400"
                />
                <input
                  type="password"
                  value={confirmCode}
                  onChange={(e) => setConfirmCode(e.target.value)}
                  placeholder="새 비밀코드 확인"
                  maxLength={SECRET_CODE_MAX}
                  className="w-full rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-sky-400"
                />
                {authMsg && (
                  <p
                    className={`text-xs font-semibold ${
                      authMsg.includes('변경') ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {authMsg}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="font-display flex-1 rounded-2xl border-2 border-sky-200/60 border-b-4 border-b-blue-950 bg-gradient-to-b from-sky-500 to-blue-700 px-4 py-2.5 text-sm text-white transition active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
                  >
                    비밀코드 변경
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onLock();
                    }}
                    className="rounded-2xl border-2 border-white/15 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
                  >
                    패널 잠금
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
