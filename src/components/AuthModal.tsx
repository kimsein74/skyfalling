import { Check, LogIn, LogOut, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  AuthUser,
  NICKNAME_MAX,
  NICKNAME_MIN,
  signInWithGoogle,
  updateUserNickname,
} from '../game/accountStore';
import { sound } from '../game/sound';

interface AuthModalProps {
  currentUser: AuthUser | null;
  subtitle?: string;
  onSuccess: (user: AuthUser) => void;
  onLogout: () => void;
  onClose: () => void;
}

export function AuthModal({
  currentUser,
  subtitle,
  onSuccess,
  onLogout,
  onClose,
}: AuthModalProps) {
  const [nickname, setNickname] = useState(currentUser?.nickname ?? '');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleLogin = async () => {
    if (submitting) return;
    sound.unlock();
    sound.playClick();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const result = await signInWithGoogle();
      if (!result.ok || !result.user) {
        setError(result.error ?? '로그인에 실패했습니다.');
        return;
      }
      onSuccess(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveNickname = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || submitting) return;
    sound.unlock();
    sound.playClick();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const result = await updateUserNickname(currentUser, nickname);
      if (!result.ok || !result.user) {
        setError(result.error ?? '닉네임 저장에 실패했습니다.');
        return;
      }
      setNotice('닉네임이 변경되었습니다!');
      onSuccess(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/68 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={currentUser ? '계정 설정' : '로그인'}
    >
      <div className="relative w-full max-w-sm rounded-3xl border-2 border-amber-200/45 bg-gradient-to-b from-slate-800/97 to-slate-950/98 p-6 shadow-[0_12px_0_rgba(2,6,23,0.78)]">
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

        {currentUser ? (
          <>
            <h2 className="font-logo text-2xl tracking-wider text-amber-300 arcade-stroke">
              PROFILE
            </h2>
            <p className="mt-1 text-xs font-semibold text-slate-300">
              {currentUser.email}
            </p>

            <form onSubmit={handleSaveNickname} className="mt-4 flex flex-col gap-3">
              <div>
                <label
                  htmlFor="profile-nickname"
                  className="mb-1 block text-xs font-bold text-slate-200"
                >
                  랭킹표 닉네임 ({NICKNAME_MIN}~{NICKNAME_MAX}자)
                </label>
                <input
                  id="profile-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={NICKNAME_MAX}
                  minLength={NICKNAME_MIN}
                  required
                  className="w-full rounded-xl border border-white/15 bg-slate-950/85 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-300"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-rose-400/40 bg-rose-950/60 px-3 py-2 text-xs font-semibold text-rose-200">
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-xl border border-emerald-400/40 bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-200">
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="font-display inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-yellow-200 border-b-4 border-b-orange-900 bg-gradient-to-b from-amber-400 to-orange-600 px-5 py-2.5 text-lg text-white shadow-lg transition hover:brightness-105 active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
              >
                <Check className="h-5 w-5" />
                <span>{submitting ? '저장 중...' : '닉네임 저장'}</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                sound.unlock();
                sound.playClick();
                onLogout();
                onClose();
              }}
              className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 text-xs font-bold text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
            >
              <LogOut className="h-4 w-4" />
              <span>로그아웃</span>
            </button>
          </>
        ) : (
          <>
            <h2 className="font-logo text-2xl tracking-wider text-amber-300 arcade-stroke">
              LOGIN
            </h2>
            <p className="mt-1.5 text-xs font-semibold leading-relaxed text-slate-300">
              {subtitle ??
                'Google 계정으로 간편하게 로그인하고 다른 플레이어들과 실시간 랭킹표를 공유해 보세요.'}
            </p>

            {error && (
              <p className="mt-4 rounded-xl border border-rose-400/40 bg-rose-950/60 px-3 py-2 text-xs font-semibold text-rose-200">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="font-display mt-5 inline-flex min-h-13 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-white border-b-4 border-b-slate-400 bg-white px-5 py-3 text-base text-slate-900 shadow-lg transition hover:bg-slate-50 active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
            >
              <LogIn className="h-5 w-5 text-sky-600" />
              <span>{submitting ? '로그인 중...' : 'Google로 로그인 / 시작하기'}</span>
            </button>

            <p className="mt-3 text-center text-[11px] font-medium text-slate-400">
              이메일 주소는 랭킹표에 공개되지 않으며 닉네임만 표시됩니다.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
