import { BookOpen, MoveHorizontal, Pause, Play, Target, X } from 'lucide-react';
import { sound } from '../game/sound';
import { TOTAL_ALTITUDE_METERS } from '../game/types';
import { KoalaLogo } from './KoalaLogo';

interface TutorialModalProps {
  onClose: () => void;
  onStartGame?: () => void;
}

export function TutorialModal({ onClose, onStartGame }: TutorialModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/72 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="게임 방법 튜토리얼"
    >
      <div className="relative flex max-h-[88dvh] w-full max-w-lg flex-col rounded-3xl border-2 border-sky-300/60 bg-gradient-to-b from-slate-800/97 to-slate-950/98 p-5 shadow-[0_12px_0_rgba(2,6,23,0.82)] sm:p-6">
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

        <div className="flex items-center gap-2.5 text-sky-300">
          <KoalaLogo className="h-9 w-9 shrink-0" />
          <div>
            <h2 className="font-display text-2xl leading-tight text-white">튜토리얼</h2>
            <p className="flex items-center gap-1 text-[11px] font-semibold text-sky-300">
              <BookOpen className="h-3 w-3" />
              <span>SKY FALLING 게임 방법</span>
            </p>
          </div>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
          {/* Goal */}
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/25 p-3.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-300">
              <Target className="h-4 w-4 shrink-0" />
              <span>게임 목표</span>
            </div>
            <p className="mt-1.5 text-slate-100">
              <strong className="text-amber-300">{TOTAL_ALTITUDE_METERS.toLocaleString()}m</strong> 고공에서
              떨어지는 코알라를 조종해 장애물을 피하고, 마지막에 나타나는{' '}
              <strong className="text-emerald-300">착지 바위</strong> 위에 안전하게 착지하세요!
            </p>
          </div>

          {/* Controls */}
          <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
            <div className="flex items-center gap-1.5 font-bold text-sky-300">
              <MoveHorizontal className="h-4 w-4 shrink-0" />
              <span>조작 방법 (좌우 이동 전용)</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-slate-200">
              <li>
                • <strong className="text-white">PC</strong>: 키보드{' '}
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-amber-200">←</span>{' '}
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-amber-200">→</span>{' '}
                또는{' '}
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-amber-200">A</span>{' '}
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-amber-200">D</span>
              </li>
              <li>
                • <strong className="text-white">모바일 · 태블릿</strong>: 하단 좌우 방향 버튼 또는 화면 좌우 터치 드래그
              </li>
              <li className="flex items-center gap-1">
                <span>•</span>
                <Pause className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  <strong className="text-white">일시정지</strong>: 상단 버튼 또는{' '}
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-200">P</span> /{' '}
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-200">Esc</span>
                </span>
              </li>
            </ul>
          </div>

          {/* Items & Hazards */}
          <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5">
            <p className="mb-2 font-bold text-amber-300">장애물 &amp; 아이템 안내</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
                  <ellipse cx="20" cy="25" rx="11" ry="12" fill="#fb923c" opacity="0.7" />
                  <polygon
                    points="11,14 16,7 25,8 30,15 28,23 21,27 12,24"
                    fill="#4b4242"
                    stroke="#1c1515"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <circle cx="20" cy="18" r="2" fill="#fde047" />
                </svg>
                <div>
                  <span className="font-bold text-rose-300">운석 (-1)</span> — 부딪히면 목숨 1개 감소 (미끄러지는 중에도 피해 적용!)
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
                  <path d="M20 12 C13 16, 7 24, 6 31 C11 29, 15 22, 18 16 Z" fill="#eab308" stroke="#713f12" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M20 12 C27 16, 33 24, 34 31 C29 29, 25 22, 22 16 Z" fill="#facc15" stroke="#713f12" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M17 13 Q14 25 20 32 Q26 25 23 13 Z" fill="#fef08a" stroke="#713f12" strokeWidth="1.8" strokeLinejoin="round" />
                  <rect x="17.5" y="7" width="5" height="6" rx="1.5" fill="#78350f" />
                </svg>
                <div>
                  <span className="font-bold text-yellow-200">바나나 껍질</span> — 밟으면 잠시 회전하며 좌우로 미끄러집니다.
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
                  <path
                    d="M20 32 C6 22, 6 10, 14 10 C18 10, 20 14, 20 16 C20 14, 22 10, 26 10 C34 10, 34 22, 20 32 Z"
                    fill="#f43f5e"
                    stroke="#fff1f2"
                    strokeWidth="2.2"
                  />
                </svg>
                <div>
                  <span className="font-bold text-rose-300">하트 (+1)</span> — 목숨을 1개 회복합니다. (시작·최대 목숨 <strong className="text-white">3개</strong>)
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
                  <polygon points="20,35 5,17 11,7 29,7 35,17" fill="#dc2626" stroke="#fde047" strokeWidth="2.6" strokeLinejoin="round" />
                  <text x="20" y="24" textAnchor="middle" fill="#fef08a" fontSize="18" fontWeight="900" fontFamily="Black Ops One, Jua, sans-serif">
                    S
                  </text>
                </svg>
                <div>
                  <span className="font-bold text-amber-300">슈퍼 코알라 (7초)</span> — 황금 방어막이 켜지며 운석과 부딪히면 폭발시키고 보너스 점수를 얻습니다!
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0" aria-hidden="true">
                  <path d="M6 21 Q20 15 34 21 L36 33 L4 33 Z" fill="#7e8896" stroke="#333a45" strokeWidth="2" strokeLinejoin="round" />
                  <ellipse cx="20" cy="20" rx="14" ry="5" fill="#5fb955" stroke="#295e2f" strokeWidth="1.8" />
                  <ellipse cx="20" cy="20" rx="6" ry="2.2" fill="#ffffff" />
                  <ellipse cx="20" cy="20" rx="3.5" ry="1.3" fill="#f97316" />
                </svg>
                <div>
                  <span className="font-bold text-emerald-300">착지 바위</span> — 정중앙에 착지하면 큰 보너스! 놓치면 다시 위로 튕겨 올라와 재도전합니다.
                </div>
              </div>
            </div>
          </div>

          {/* Difficulty & Ranking Tip */}
          <div className="rounded-2xl border border-amber-300/25 bg-amber-950/20 p-3.5 text-slate-200">
            <p className="font-bold text-amber-200">난이도 &amp; 랭킹 팁</p>
            <p className="mt-1">
              <strong className="text-white">하 → 중 → 상 → 임파서블</strong>로 갈수록 낙하 속도가 빨라지고 착지 바위가 작아지며 좌우로 움직입니다. Google 로그인 후 플레이하면 난이도별 최고 기록이 실시간 랭킹표에 저장됩니다.
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          {onStartGame && (
            <button
              type="button"
              onClick={() => {
                sound.unlock();
                onClose();
                onStartGame();
              }}
              className="font-display inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl border-2 border-yellow-200 border-b-4 border-b-orange-900 bg-gradient-to-b from-amber-400 to-orange-600 px-5 py-2.5 text-base text-white transition active:translate-y-0.5 active:border-b-2"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>바로 시작</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sound.unlock();
              sound.playClick();
              onClose();
            }}
            className={`font-display inline-flex min-h-11 items-center justify-center rounded-2xl border-2 border-slate-400/35 border-b-4 border-b-slate-950 bg-slate-700 px-6 py-2.5 text-sm text-white transition hover:bg-slate-600 active:translate-y-0.5 active:border-b-2 ${
              onStartGame ? '' : 'flex-1'
            }`}
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
