import { Crown, Loader2, Medal, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AuthUser, RankingEntry, subscribeRankings } from '../game/accountStore';
import { sound } from '../game/sound';
import { DIFFICULTY_LIST, DifficultyId } from '../game/types';

interface RankingModalProps {
  initialDifficulty: DifficultyId;
  currentUser: AuthUser | null;
  seasonLabel?: string;
  onClose: () => void;
  onOpenAuth: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}초`;
}

export function RankingModal({
  initialDifficulty,
  currentUser,
  seasonLabel,
  onClose,
  onOpenAuth,
}: RankingModalProps) {
  const [selectedDiff, setSelectedDiff] = useState<DifficultyId>(initialDifficulty);
  const [entries, setEntries] = useState<RankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    setErrorMsg('');
    const unsubscribe = subscribeRankings(
      selectedDiff,
      (nextEntries) => {
        setEntries(nextEntries);
        setLoading(false);
      },
      () => {
        setErrorMsg('랭킹을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [selectedDiff]);

  const myBestIndex = currentUser
    ? entries.findIndex((e) => e.uid === currentUser.uid)
    : -1;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/68 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="실시간 랭킹표"
    >
      <div className="relative flex max-h-[86dvh] w-full max-w-lg flex-col rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-slate-800/97 to-slate-950/98 p-5 shadow-[0_12px_0_rgba(2,6,23,0.8)] sm:p-6">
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

        <div className="flex flex-wrap items-center gap-2 text-amber-300">
          <Trophy className="h-6 w-6" />
          <h2 className="font-logo text-2xl tracking-wider arcade-stroke">RANKING</h2>
          {seasonLabel && (
            <span className="rounded-md border border-amber-300/40 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
              {seasonLabel}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs font-semibold text-slate-300">
          난이도별 실시간 공유 랭킹표 · 1인 최고 기록 기준
        </p>

        {/* Difficulty filter tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1.5" role="tablist" aria-label="난이도별 랭킹">
          {DIFFICULTY_LIST.map((item) => {
            const active = item.id === selectedDiff;
            const isImp = item.id === 'impossible';
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  setSelectedDiff(item.id);
                }}
                className={`font-display whitespace-nowrap rounded-xl border-2 px-2 py-2 text-xs transition sm:text-sm ${
                  active
                    ? isImp
                      ? 'border-yellow-300 bg-gradient-to-b from-rose-500 to-rose-700 text-white'
                      : 'border-amber-200 bg-gradient-to-b from-sky-500 to-blue-700 text-white'
                    : 'border-white/10 bg-slate-900/75 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Ranking table */}
        <div className="mt-4 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/65">
          {loading ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-slate-300">
              <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
              <p className="mt-2.5 text-xs font-semibold">랭킹 불러오는 중...</p>
            </div>
          ) : errorMsg ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <p className="text-sm font-bold text-rose-300">{errorMsg}</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <Trophy className="h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm font-bold text-slate-300">
                아직 등록된 기록이 없습니다.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {currentUser
                  ? '게임을 플레이하면 자동으로 순위에 올라갑니다!'
                  : 'Google 로그인 후 플레이하면 공유 랭킹표에 기록됩니다.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="sticky top-0 border-b border-white/10 bg-slate-900/95 text-[11px] font-bold text-slate-400">
                <tr>
                  <th className="w-12 py-2.5 pl-3 text-center">순위</th>
                  <th className="py-2.5 px-2">닉네임</th>
                  <th className="py-2.5 px-2 text-right">점수</th>
                  <th className="hidden py-2.5 px-2 text-center sm:table-cell">기록</th>
                  <th className="py-2.5 pr-3 pl-2 text-right">운석</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {entries.map((entry, idx) => {
                  const rank = idx + 1;
                  const isMine = currentUser?.uid === entry.uid;
                  return (
                    <tr
                      key={entry.id}
                      className={isMine ? 'bg-amber-400/12 font-bold' : 'hover:bg-white/5'}
                    >
                      <td className="py-2.5 pl-3 text-center font-logo tabular-nums">
                        {rank === 1 ? (
                          <Crown className="mx-auto h-5 w-5 fill-amber-400 text-amber-200" />
                        ) : rank === 2 ? (
                          <Medal className="mx-auto h-4 w-4 text-slate-200" />
                        ) : rank === 3 ? (
                          <Medal className="mx-auto h-4 w-4 text-orange-400" />
                        ) : (
                          <span className="text-slate-400">{rank}</span>
                        )}
                      </td>
                      <td className="max-w-[130px] truncate py-2.5 px-2 text-white">
                        <span>{entry.nickname}</span>
                        {isMine && (
                          <span className="ml-1.5 text-[10px] font-bold text-amber-300">나</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-logo tabular-nums text-amber-300">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="hidden py-2.5 px-2 text-center tabular-nums sm:table-cell">
                        {entry.cleared ? (
                          <span className="text-emerald-300">
                            완주 {formatTime(entry.elapsedSeconds)}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            남음 {entry.altitude.toLocaleString()}m
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 pl-2 text-right tabular-nums text-rose-300">
                        {entry.meteorsSmashed}개
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer status */}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          {currentUser ? (
            <span className="font-semibold text-slate-300">
              {myBestIndex >= 0
                ? `${currentUser.nickname}님 현재 순위: ${myBestIndex + 1}위`
                : `${currentUser.nickname}님, 아직 이 난이도 기록이 없어요.`}
            </span>
          ) : (
            <>
              <span className="text-slate-400">기록을 남기려면 로그인이 필요해요.</span>
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  onClose();
                  onOpenAuth();
                }}
                className="font-display whitespace-nowrap rounded-xl border border-amber-200/50 bg-amber-500/20 px-3 py-1.5 text-amber-200 transition hover:bg-amber-500/30"
              >
                로그인
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
