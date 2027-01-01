import {
  Check,
  Download,
  Flag,
  FlaskConical,
  Heart,
  History,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Megaphone,
  Pencil,
  Play,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AuthUser, RankingEntry, subscribeRankings } from '../game/accountStore';
import {
  ADMIN_NOTE_MAX,
  ANNOUNCEMENT_MAX,
  AdminLogAction,
  AdminLogEntry,
  AllowedAdminEmail,
  AnnouncementTone,
  CreatorAccessStatus,
  GameLiveConfig,
  LIVE_EVENT_PRESETS,
  MAINTENANCE_MSG_MAX,
  SEASON_LABEL_MAX,
  SECRET_CODE_MAX,
  SECRET_CODE_MIN,
  addAllowedAdminEmail,
  checkCreatorSecretStatus,
  deleteAllowedAdminEmail,
  deleteRankingEntryByAdmin,
  replaceAllowedAdminEmail,
  resetDifficultyRankingsByAdmin,
  saveCreatorSecretCode,
  saveLiveGameConfig,
  subscribeAdminLogs,
  subscribeAllowedAdminEmails,
  verifyCreatorSecretCode,
} from '../game/adminStore';
import { sound } from '../game/sound';
import { DIFFICULTY_LIST, DifficultyId, GameState, ItemKind } from '../game/types';
import { KoalaLogo } from './KoalaLogo';

export interface CreatorSandboxActions {
  gameState: GameState;
  godMode: boolean;
  onToggleGodMode: (enabled: boolean) => void;
  onTriggerSuper: () => void;
  onRefillLives: () => void;
  onJumpToRock: () => void;
  onSpawnItem: (kind: ItemKind) => void;
  onQuickStartDifficulty: (diff: DifficultyId) => void;
}

interface CreatorModalProps {
  currentUser: AuthUser | null;
  liveConfig: GameLiveConfig;
  unlocked: boolean;
  sandbox: CreatorSandboxActions;
  onUnlock: () => void;
  onLock: () => void;
  onRequestLogin: () => void;
  onClose: () => void;
}

type CreatorTab = 'ops' | 'sandbox' | 'rankings' | 'emails' | 'logs' | 'security';

const TONE_OPTIONS: { id: AnnouncementTone; label: string; dot: string; active: string }[] = [
  { id: 'amber', label: '골드', dot: 'bg-amber-400', active: 'border-amber-300 bg-amber-500/25 text-amber-100' },
  { id: 'sky', label: '하늘', dot: 'bg-sky-400', active: 'border-sky-300 bg-sky-500/25 text-sky-100' },
  { id: 'emerald', label: '에메랄드', dot: 'bg-emerald-400', active: 'border-emerald-300 bg-emerald-500/25 text-emerald-100' },
  { id: 'rose', label: '긴급', dot: 'bg-rose-400', active: 'border-rose-300 bg-rose-500/25 text-rose-100' },
];

const LOG_ACTION_META: Record<AdminLogAction, { label: string; cls: string }> = {
  config_update: { label: '운영 설정', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' },
  ranking_delete: { label: '랭킹 삭제', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/35' },
  ranking_reset: { label: '랭킹 초기화', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/35' },
  email_add: { label: '이메일 추가', cls: 'bg-violet-500/20 text-violet-200 border-violet-400/35' },
  email_update: { label: '이메일 수정', cls: 'bg-violet-500/20 text-violet-200 border-violet-400/35' },
  email_delete: { label: '이메일 삭제', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/35' },
  secret_rotate: { label: '비밀코드', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/35' },
};

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatLogTime(ms: number): string {
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${min}`;
}

export function CreatorModal({
  currentUser,
  liveConfig,
  unlocked,
  sandbox,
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

  // Sandbox quick notice
  const [sandboxNotice, setSandboxNotice] = useState('');

  // Ranking moderation
  const [rankDiff, setRankDiff] = useState<DifficultyId>('normal');
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [loadingRankings, setLoadingRankings] = useState(false);
  const [rankSearch, setRankSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);
  const [rankNotice, setRankNotice] = useState('');

  // Allowed creator email management
  const [adminEmails, setAdminEmails] = useState<AllowedAdminEmail[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [emailsUnauthorized, setEmailsUnauthorized] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailNote, setEmailNote] = useState('');
  const [emailMsg, setEmailMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const [editingOldEmail, setEditingOldEmail] = useState<string | null>(null);
  const [editEmailInput, setEditEmailInput] = useState('');
  const [editNoteInput, setEditNoteInput] = useState('');
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState<string | null>(null);

  // Audit logs
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState(false);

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
    setConfirmResetAll(false);
    setRankNotice('');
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

  useEffect(() => {
    if (!unlocked || tab !== 'emails') return;
    setEmailsLoading(true);
    setEmailsUnauthorized(false);
    setEmailMsg(null);
    setEditingOldEmail(null);
    setConfirmDeleteEmail(null);
    const unsubscribe = subscribeAllowedAdminEmails(
      (items) => {
        setAdminEmails(items);
        setEmailsLoading(false);
        setEmailsUnauthorized(false);
      },
      () => {
        setAdminEmails([]);
        setEmailsLoading(false);
        setEmailsUnauthorized(true);
      }
    );
    return unsubscribe;
  }, [unlocked, tab]);

  useEffect(() => {
    if (!unlocked || tab !== 'logs') return;
    setLogsLoading(true);
    setLogsError(false);
    const unsubscribe = subscribeAdminLogs(
      (items) => {
        setLogs(items);
        setLogsLoading(false);
      },
      () => {
        setLogs([]);
        setLogsLoading(false);
        setLogsError(true);
      }
    );
    return unsubscribe;
  }, [unlocked, tab]);

  const filteredRankings = useMemo(() => {
    const q = rankSearch.trim().toLowerCase();
    if (!q) return rankings;
    return rankings.filter((r) => r.nickname.toLowerCase().includes(q));
  }, [rankings, rankSearch]);

  const rankStats = useMemo(() => {
    if (rankings.length === 0) return { count: 0, topScore: 0, clearRate: 0 };
    const topScore = rankings.reduce((acc, r) => Math.max(acc, r.score), 0);
    const clears = rankings.filter((r) => r.cleared).length;
    return {
      count: rankings.length,
      topScore,
      clearRate: Math.round((clears / rankings.length) * 100),
    };
  }, [rankings]);

  const flashSandbox = (msg: string) => {
    setSandboxNotice(msg);
    window.setTimeout(() => setSandboxNotice(''), 2000);
  };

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

  const handleDeleteRank = async (entry: RankingEntry) => {
    sound.unlock();
    setDeletingId(entry.id);
    try {
      await deleteRankingEntryByAdmin(entry.id, `${entry.nickname} (${entry.score.toLocaleString()}점)`);
      sound.playClick();
      setConfirmDeleteId(null);
      setRankNotice('선택한 기록이 삭제되었습니다.');
      window.setTimeout(() => setRankNotice(''), 2200);
    } catch {
      sound.playAdminDeny();
      setRankNotice('삭제 권한이 없거나 오류가 발생했습니다.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleResetAllRankings = async () => {
    sound.unlock();
    if (rankings.length === 0) return;
    setResettingAll(true);
    try {
      const label = DIFFICULTY_LIST.find((d) => d.id === rankDiff)?.label ?? rankDiff;
      const res = await resetDifficultyRankingsByAdmin(
        rankings.map((r) => r.id),
        label
      );
      sound.playAdminUnlock();
      setConfirmResetAll(false);
      setRankNotice(`${label} 난이도 ${res.deletedCount}건이 초기화되었습니다.`);
      window.setTimeout(() => setRankNotice(''), 2800);
    } catch {
      sound.playAdminDeny();
      setRankNotice('랭킹 초기화에 실패했습니다.');
    } finally {
      setResettingAll(false);
    }
  };

  const handleExportCsv = () => {
    sound.unlock();
    sound.playClick();
    if (rankings.length === 0) return;
    const header = ['순위', '닉네임', '난이도', '점수', '완주여부', '남은고도(m)', '소요시간(초)', '운석파괴'];
    const rows = rankings.map((r, i) => [
      i + 1,
      r.nickname,
      r.difficulty,
      r.score,
      r.cleared ? '완주' : '실패',
      r.altitude,
      r.elapsedSeconds,
      r.meteorsSmashed,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skyfalling_rankings_${rankDiff}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setRankNotice('CSV 파일로 내보냈습니다.');
    window.setTimeout(() => setRankNotice(''), 2200);
  };

  const handleAddEmail = async (e: FormEvent) => {
    e.preventDefault();
    sound.unlock();
    setEmailMsg(null);
    setEmailBusy(true);
    const res = await addAllowedAdminEmail(emailInput, emailNote);
    setEmailBusy(false);
    if (!res.ok) {
      sound.playAdminDeny();
      setEmailMsg({ text: res.error ?? '이메일 추가에 실패했습니다.', ok: false });
      return;
    }
    sound.playAdminUnlock();
    setEmailInput('');
    setEmailNote('');
    setEmailMsg({ text: '접근 이메일이 추가되었습니다.', ok: true });
    window.setTimeout(() => setEmailMsg(null), 2500);
  };

  const handleStartEditEmail = (item: AllowedAdminEmail) => {
    sound.playClick();
    setEditingOldEmail(item.email);
    setEditEmailInput(item.email);
    setEditNoteInput(item.note);
    setConfirmDeleteEmail(null);
    setEmailMsg(null);
  };

  const handleCancelEditEmail = () => {
    setEditingOldEmail(null);
    setEditEmailInput('');
    setEditNoteInput('');
  };

  const handleSaveEditEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingOldEmail) return;
    sound.unlock();
    setEmailMsg(null);
    setEmailBusy(true);
    const res = await replaceAllowedAdminEmail(editingOldEmail, editEmailInput, editNoteInput);
    setEmailBusy(false);
    if (!res.ok) {
      sound.playAdminDeny();
      setEmailMsg({ text: res.error ?? '이메일 수정에 실패했습니다.', ok: false });
      return;
    }
    sound.playAdminUnlock();
    handleCancelEditEmail();
    setEmailMsg({ text: '접근 이메일이 수정되었습니다.', ok: true });
    window.setTimeout(() => setEmailMsg(null), 2500);
  };

  const handleDeleteEmail = async (email: string) => {
    sound.unlock();
    setEmailMsg(null);
    setEmailBusy(true);
    const res = await deleteAllowedAdminEmail(email);
    setEmailBusy(false);
    if (!res.ok) {
      sound.playAdminDeny();
      setEmailMsg({ text: res.error ?? '이메일 삭제에 실패했습니다.', ok: false });
      return;
    }
    sound.playClick();
    setConfirmDeleteEmail(null);
    setEmailMsg({ text: '접근 이메일이 삭제되었습니다.', ok: true });
    window.setTimeout(() => setEmailMsg(null), 2500);
  };

  const showConsole = unlocked && (status === 'configured' || status === 'needs_setup');
  const inPlayOrPaused = sandbox.gameState === 'PLAYING' || sandbox.gameState === 'PAUSED';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/76 px-3 py-4 backdrop-blur-md sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-label="제작자 운영 패널"
    >
      <div className="relative flex max-h-[90dvh] w-full max-w-xl flex-col rounded-3xl border-2 border-emerald-400/55 bg-gradient-to-b from-slate-800/97 to-slate-950/98 p-4 shadow-[0_14px_0_rgba(2,6,23,0.85)] sm:p-6">
        <button
          type="button"
          onClick={() => {
            sound.unlock();
            sound.playClick();
            onClose();
          }}
          aria-label="닫기"
          className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900/80 text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-emerald-300">
          <KoalaLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xl leading-tight tracking-wide text-white sm:text-2xl">
              제작자 운영 모드
            </h2>
            <p className="text-[11px] font-semibold text-slate-400">
              SKY FALLING · 실시간 밸런스 · 테스트 · 감사 로그
            </p>
          </div>
        </div>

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
          <div className="mt-3.5 flex min-h-0 flex-1 flex-col">
            {/* Console Tabs: 2x3 on narrow mobile, 1x6 on sm+ */}
            <div className="grid grid-cols-3 gap-1 sm:grid-cols-6" role="tablist">
              {[
                { id: 'ops' as CreatorTab, label: '운영', icon: Wrench, activeCls: 'border-emerald-300 bg-emerald-600/35 text-emerald-100' },
                { id: 'sandbox' as CreatorTab, label: '테스트', icon: FlaskConical, activeCls: 'border-teal-300 bg-teal-600/35 text-teal-100' },
                { id: 'rankings' as CreatorTab, label: '랭킹', icon: Trophy, activeCls: 'border-amber-300 bg-amber-600/35 text-amber-100' },
                { id: 'emails' as CreatorTab, label: '이메일', icon: Mail, activeCls: 'border-violet-300 bg-violet-600/35 text-violet-100' },
                { id: 'logs' as CreatorTab, label: '로그', icon: History, activeCls: 'border-cyan-300 bg-cyan-600/35 text-cyan-100' },
                { id: 'security' as CreatorTab, label: '비밀코드', icon: KeyRound, activeCls: 'border-sky-300 bg-sky-600/35 text-sky-100' },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      sound.playClick();
                      setTab(t.id);
                      if (t.id === 'emails') setEmailMsg(null);
                      if (t.id === 'security') setAuthMsg('');
                    }}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 px-1.5 py-2 text-[11px] font-bold transition sm:text-xs ${
                      active
                        ? t.activeCls
                        : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: LIVE OPERATIONS & BALANCE */}
            {tab === 'ops' && (
              <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {/* One-click event presets */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>원클릭 이벤트 프리셋</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {LIVE_EVENT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setDraft((d) => ({ ...d, ...preset.patch }));
                        }}
                        title={preset.description}
                        className="rounded-xl border border-white/10 bg-slate-900 px-2 py-2 text-center transition hover:border-amber-300/60 hover:bg-slate-800"
                      >
                        <div className="text-[11px] font-bold text-white">{preset.label}</div>
                        <div className="mt-0.5 truncate text-[10px] text-slate-400">
                          {preset.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Announcement + Tone + Season Label */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200">
                      <Megaphone className="h-4 w-4" />
                      공지 배너 &amp; 시즌 라벨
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
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {TONE_OPTIONS.map((tone) => (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, announcementTone: tone.id }))}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                            draft.announcementTone === tone.id
                              ? tone.active
                              : 'border-white/10 bg-slate-900 text-slate-400'
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
                          <span>{tone.label}</span>
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={draft.seasonLabel}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          seasonLabel: e.target.value.slice(0, SEASON_LABEL_MAX),
                        }))
                      }
                      placeholder="시즌 배지 (예: S1)"
                      maxLength={SEASON_LABEL_MAX}
                      className="w-32 rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1 text-[11px] text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                  </div>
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

                {/* Live Event Multipliers & Spawn Balance */}
                <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-sky-200">이벤트 점수 배수</span>
                      <span className="font-logo tabular-nums text-amber-300">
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
                      className="mt-1 w-full accent-amber-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-sky-200">전체 낙하 속도 배수</span>
                      <span className="font-logo tabular-nums text-cyan-300">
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
                      className="mt-1 w-full accent-cyan-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-rose-200">운석 출현 배수</span>
                      <span className="font-logo tabular-nums text-rose-300">
                        {draft.meteorRateMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.05}
                      value={draft.meteorRateMultiplier}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, meteorRateMultiplier: Number(e.target.value) }))
                      }
                      className="mt-1 w-full accent-rose-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-pink-200">하트 출현 배수</span>
                      <span className="font-logo tabular-nums text-pink-300">
                        {draft.heartRateMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.5}
                      step={0.1}
                      value={draft.heartRateMultiplier}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, heartRateMultiplier: Number(e.target.value) }))
                      }
                      className="mt-1 w-full accent-pink-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-yellow-200">슈퍼 S 출현 배수</span>
                      <span className="font-logo tabular-nums text-yellow-300">
                        {draft.superRateMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.5}
                      step={0.1}
                      value={draft.superRateMultiplier}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, superRateMultiplier: Number(e.target.value) }))
                      }
                      className="mt-1 w-full accent-yellow-400"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-200">착지 바위 크기 배수</span>
                      <span className="font-logo tabular-nums text-emerald-300">
                        {draft.rockWidthMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.5}
                      step={0.05}
                      value={draft.rockWidthMultiplier}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, rockWidthMultiplier: Number(e.target.value) }))
                      }
                      className="mt-1 w-full accent-emerald-400"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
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

            {/* TAB 2: CREATOR IN-GAME SANDBOX */}
            {tab === 'sandbox' && (
              <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                <div className="rounded-2xl border border-teal-400/30 bg-teal-950/25 px-3.5 py-2.5 text-[11px] leading-relaxed text-teal-100">
                  테스트 도구는 제작자 브라우저에만 즉시 적용되며, <strong>사용한 판의 기록은 랭킹 공정성을 위해 서버에 저장되지 않습니다.</strong>
                </div>

                {/* God Mode Toggle */}
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                      <Shield className="h-4 w-4" />
                      무적 테스트 모드
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      운석 피해·바나나 미끄러짐을 모두 방어합니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      const next = !sandbox.godMode;
                      sandbox.onToggleGodMode(next);
                      flashSandbox(next ? '무적 모드 ON' : '무적 모드 OFF');
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      sandbox.godMode
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {sandbox.godMode ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Active Play Quick Actions */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-200">실시간 조작 액션</span>
                    {!inPlayOrPaused && (
                      <span className="text-[10px] font-semibold text-slate-400">
                        플레이 중에 활성화됩니다
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={!inPlayOrPaused}
                      onClick={() => {
                        sound.unlock();
                        sandbox.onTriggerSuper();
                        flashSandbox('슈퍼 코알라 7초 발동!');
                      }}
                      className="flex flex-col items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2 py-2.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
                    >
                      <Zap className="h-4 w-4" />
                      <span>슈퍼 7초</span>
                    </button>
                    <button
                      type="button"
                      disabled={!inPlayOrPaused}
                      onClick={() => {
                        sound.unlock();
                        sandbox.onRefillLives();
                        flashSandbox('목숨 3/3 채우기 완료');
                      }}
                      className="flex flex-col items-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-2 py-2.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-40"
                    >
                      <Heart className="h-4 w-4" />
                      <span>목숨 가득</span>
                    </button>
                    <button
                      type="button"
                      disabled={!inPlayOrPaused}
                      onClick={() => {
                        sound.unlock();
                        sandbox.onJumpToRock();
                        flashSandbox('착지 바위 구간 이동!');
                        onClose();
                      }}
                      className="flex flex-col items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-500/15 px-2 py-2.5 text-[11px] font-bold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-40"
                    >
                      <Flag className="h-4 w-4" />
                      <span>착지 점프</span>
                    </button>
                  </div>
                </div>

                {/* Spawn Items Immediately */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <p className="mb-2 text-xs font-bold text-violet-200">아이템·장애물 즉시 소환</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { kind: 'meteor', label: '운석', cls: 'border-orange-400/35 bg-orange-500/15 text-orange-200' },
                        { kind: 'banana', label: '바나나', cls: 'border-yellow-400/35 bg-yellow-500/15 text-yellow-200' },
                        { kind: 'heart', label: '하트', cls: 'border-rose-400/35 bg-rose-500/15 text-rose-200' },
                        { kind: 'superS', label: '슈퍼 S', cls: 'border-amber-300/45 bg-red-600/25 text-yellow-200' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.kind}
                        type="button"
                        disabled={!inPlayOrPaused}
                        onClick={() => {
                          sound.unlock();
                          sound.playClick();
                          sandbox.onSpawnItem(item.kind);
                          flashSandbox(`${item.label} 소환됨!`);
                        }}
                        className={`rounded-xl border px-2 py-2 text-xs font-bold transition hover:brightness-125 disabled:opacity-40 ${item.cls}`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Jump Into Difficulty */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
                  <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-sky-200">
                    <Play className="h-3.5 w-3.5" />
                    <span>난이도별 즉시 테스트 시작</span>
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIFFICULTY_LIST.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sound.unlock();
                          sandbox.onQuickStartDifficulty(item.id);
                          onClose();
                        }}
                        className="rounded-xl border border-white/15 bg-slate-900 px-2 py-2 text-xs font-bold text-white transition hover:border-sky-300 hover:bg-slate-800"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {sandboxNotice && (
                  <p className="text-center text-xs font-bold text-teal-300">{sandboxNotice}</p>
                )}
              </div>
            )}

            {/* TAB 3: RANKING MODERATION, STATS, SEARCH, CSV & RESET */}
            {tab === 'rankings' && (
              <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2">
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

                {/* Stats Summary (derived from existing snapshot — zero extra reads) */}
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-xl border border-white/10 bg-slate-950/65 px-2 py-1.5">
                    <div className="text-[10px] font-bold text-slate-400">등록 수</div>
                    <div className="font-logo text-sm tabular-nums text-white">{rankStats.count}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/65 px-2 py-1.5">
                    <div className="text-[10px] font-bold text-slate-400">최고 점수</div>
                    <div className="font-logo text-sm tabular-nums text-amber-300">
                      {rankStats.topScore.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/65 px-2 py-1.5">
                    <div className="text-[10px] font-bold text-slate-400">완주율</div>
                    <div className="font-logo text-sm tabular-nums text-emerald-300">
                      {rankStats.clearRate}%
                    </div>
                  </div>
                </div>

                {/* Search + CSV + Reset Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative min-w-[140px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={rankSearch}
                      onChange={(e) => setRankSearch(e.target.value)}
                      placeholder="닉네임 검색"
                      className="w-full rounded-xl border border-white/10 bg-slate-900 py-1.5 pr-2.5 pl-8 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={rankings.length === 0}
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CSV</span>
                  </button>
                  {confirmResetAll ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={resettingAll}
                        onClick={() => void handleResetAllRankings()}
                        className="rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500"
                      >
                        {resettingAll ? '초기화 중...' : '전체 삭제 확인'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetAll(false)}
                        className="rounded-xl bg-slate-700 px-2 py-1.5 text-[11px] font-bold text-slate-200"
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={rankings.length === 0}
                      onClick={() => {
                        sound.playClick();
                        setConfirmResetAll(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>전체 초기화</span>
                    </button>
                  )}
                </div>

                {rankNotice && (
                  <p className="text-center text-[11px] font-bold text-emerald-300">{rankNotice}</p>
                )}

                <div className="flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/65">
                  {loadingRankings ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
                    </div>
                  ) : filteredRankings.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      {rankSearch ? '검색 결과가 없습니다.' : '등록된 기록이 없습니다.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {filteredRankings.map((entry, idx) => (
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
                            {entry.cleared && (
                              <span className="hidden rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 sm:inline">
                                완주
                              </span>
                            )}
                          </div>
                          {confirmDeleteId === entry.id ? (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === entry.id}
                                onClick={() => void handleDeleteRank(entry)}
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

            {/* TAB 4: ALLOWED CREATOR EMAILS (preserved) */}
            {tab === 'emails' && (
              <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
                {emailsLoading ? (
                  <div className="flex flex-col items-center justify-center py-10 text-slate-300">
                    <Loader2 className="h-6 w-6 animate-spin text-violet-300" />
                    <p className="mt-2 text-xs font-semibold">목록 불러오는 중...</p>
                  </div>
                ) : emailsUnauthorized ? (
                  <div className="rounded-2xl border border-amber-400/30 bg-amber-950/25 px-4 py-6 text-center">
                    <Lock className="mx-auto h-7 w-7 text-amber-300" />
                    <p className="mt-2.5 text-xs font-bold text-amber-100">
                      추가 접근 이메일 관리는 기본 제작자 계정에서만 수정할 수 있습니다.
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      권한 탈취 및 잠김 방지를 위해 기본 소유자 계정은 변경되지 않으며, 등록된 이메일만 운영 모드를 함께 사용할 수 있습니다.
                    </p>
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={(e) => void handleAddEmail(e)}
                      className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/65 p-3.5"
                    >
                      <p className="text-xs font-bold text-violet-200">
                        접근 허용 Google 이메일 추가
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-400">
                        등록된 인증 Google 계정은 비밀코드 입력 후 제작자 모드에 접근할 수 있습니다. (잠김 방지를 위해 기본 소유자 계정은 고정 유지)
                      </p>
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="example@gmail.com"
                        maxLength={254}
                        required
                        className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-violet-400"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={emailNote}
                          onChange={(e) => setEmailNote(e.target.value.slice(0, ADMIN_NOTE_MAX))}
                          placeholder="메모 (예: 보조 계정, 공동 운영)"
                          maxLength={ADMIN_NOTE_MAX}
                          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-violet-400"
                        />
                        <button
                          type="submit"
                          disabled={emailBusy || !emailInput.trim()}
                          className="font-display inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-violet-200/60 border-b-4 border-b-violet-950 bg-gradient-to-b from-violet-500 to-purple-700 px-3.5 py-2 text-xs text-white transition active:translate-y-0.5 active:border-b-2 disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>추가</span>
                        </button>
                      </div>
                      {emailMsg && (
                        <p
                          className={`text-xs font-semibold ${
                            emailMsg.ok ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {emailMsg.text}
                        </p>
                      )}
                    </form>

                    <div className="rounded-2xl border border-white/10 bg-slate-950/65">
                      {adminEmails.length === 0 ? (
                        <p className="py-7 text-center text-xs text-slate-400">
                          추가로 등록된 접근 이메일이 없습니다.
                        </p>
                      ) : (
                        <div className="divide-y divide-white/5">
                          {adminEmails.map((item) =>
                            editingOldEmail === item.email ? (
                              <form
                                key={item.email}
                                onSubmit={(e) => void handleSaveEditEmail(e)}
                                className="space-y-2 p-3"
                              >
                                <input
                                  type="email"
                                  value={editEmailInput}
                                  onChange={(e) => setEditEmailInput(e.target.value)}
                                  maxLength={254}
                                  required
                                  className="w-full rounded-lg border border-violet-400/60 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                                />
                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    value={editNoteInput}
                                    onChange={(e) =>
                                      setEditNoteInput(e.target.value.slice(0, ADMIN_NOTE_MAX))
                                    }
                                    placeholder="메모"
                                    maxLength={ADMIN_NOTE_MAX}
                                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none"
                                  />
                                  <button
                                    type="submit"
                                    disabled={emailBusy}
                                    className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                                  >
                                    저장
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleCancelEditEmail}
                                    className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200"
                                  >
                                    취소
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <div
                                key={item.email}
                                className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-bold text-white">{item.email}</p>
                                  {item.note && (
                                    <p className="truncate text-[11px] text-slate-400">
                                      {item.note}
                                    </p>
                                  )}
                                </div>
                                {confirmDeleteEmail === item.email ? (
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={emailBusy}
                                      onClick={() => void handleDeleteEmail(item.email)}
                                      className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-500"
                                    >
                                      삭제 확인
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteEmail(null)}
                                      className="rounded-lg bg-slate-700 px-2 py-1 text-[11px] font-bold text-slate-200"
                                    >
                                      취소
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditEmail(item)}
                                      aria-label={`${item.email} 수정`}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-violet-400/30 bg-violet-500/15 text-violet-200 transition hover:bg-violet-500/30"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sound.playClick();
                                        setConfirmDeleteEmail(item.email);
                                        setEditingOldEmail(null);
                                      }}
                                      aria-label={`${item.email} 삭제`}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/15 text-rose-300 transition hover:bg-rose-500/30"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 5: IMMUTABLE AUDIT LOG */}
            {tab === 'logs' && (
              <div className="mt-3 flex min-h-0 flex-1 flex-col">
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span>최근 운영 작업 기록 (최대 25건 · 수정/삭제 불가)</span>
                </div>
                <div className="flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/65">
                  {logsLoading ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 className="h-6 w-6 animate-spin text-cyan-300" />
                    </div>
                  ) : logsError ? (
                    <p className="py-10 text-center text-xs text-rose-300">
                      활동 로그를 불러오지 못했습니다.
                    </p>
                  ) : logs.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      아직 기록된 제작자 활동이 없습니다.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {logs.map((log) => {
                        const meta = LOG_ACTION_META[log.action] ?? {
                          label: log.action,
                          cls: 'bg-slate-700 text-slate-200 border-white/15',
                        };
                        return (
                          <div key={log.id} className="space-y-1 px-3 py-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${meta.cls}`}
                              >
                                {meta.label}
                              </span>
                              <span className="tabular-nums text-[10px] text-slate-500">
                                {formatLogTime(log.createdAtMs)}
                              </span>
                            </div>
                            <p className="font-semibold text-white">{log.summary}</p>
                            <p className="truncate text-[10px] text-slate-500">{log.actorEmail}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: SECRET CODE ROTATION (preserved) */}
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
