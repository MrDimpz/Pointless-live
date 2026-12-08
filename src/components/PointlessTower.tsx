import React from 'react';
import { Award, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import type { TowerRevealState } from '../types/game';

interface PointlessTowerProps {
  reveal: TowerRevealState | null;
  jackpot: number;
  darkMode: boolean;
}

const TOTAL_SEGMENTS = 25; // Each segment represents 4 points (100 -> 0)

export const PointlessTower: React.FC<PointlessTowerProps> = ({
  reveal,
  jackpot,
  darkMode,
}) => {
  const displayScore = reveal ? reveal.currentDisplayScore : 100;
  const status = reveal?.status ?? 'idle';

  const isWrong = status === 'wrong';
  const isPointless = status === 'pointless';
  const isCounting = status === 'counting';
  const isStopped = status === 'stopped';

  // How many segments from the bottom should be lit (0..25)
  const litSegments = isWrong
    ? TOTAL_SEGMENTS
    : isPointless
      ? 0
      : Math.ceil((Math.max(0, Math.min(100, displayScore)) / 100) * TOTAL_SEGMENTS);

  const statusText = isPointless
    ? 'POINTLESS! +£250'
    : isWrong
      ? reveal?.isDuplicate
        ? 'DUPLICATE · 100'
        : 'INCORRECT · 100'
      : isCounting
        ? 'COUNTING DOWN...'
        : isStopped
          ? displayScore <= 10
            ? 'SUPERB LOW SCORE'
            : 'CORRECT ANSWER'
          : '100-PERSON COLUMN';

  return (
    <div
      className={`pl-tower-bezel rounded-2xl p-[3px] h-full flex flex-col ${
        isPointless ? 'pl-pointless-glow' : ''
      }`}
    >
      <div
        className={`flex-1 rounded-[13px] px-3.5 py-3.5 flex flex-col justify-between gap-3 ${
          darkMode
            ? 'bg-gradient-to-b from-[#0E1642] via-[#0B0F2E] to-[#080A20] text-white'
            : 'bg-gradient-to-b from-[#131D54] via-[#0D133A] to-[#0A0D29] text-white'
        }`}
      >
        {/* Top Digital Score Display */}
        <div className="text-center space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-blue-200/80 px-1">
            <span>Tower</span>
            <span className="font-pl-mono text-[#FFE47A]">£{jackpot.toLocaleString()}</span>
          </div>

          <div
            className={`relative rounded-xl border px-3 py-2.5 transition-colors duration-200 ${
              isPointless
                ? 'bg-amber-500/20 border-[#F6C915] text-[#FFE47A]'
                : isWrong
                  ? 'bg-red-600/25 border-red-400 text-red-200'
                  : isStopped
                    ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-100'
                    : 'bg-[#070B22] border-blue-400/35 text-white'
            }`}
          >
            <div className="font-pl-mono text-4xl sm:text-5xl font-extrabold leading-none tracking-tight tabular-nums">
              {isWrong ? '100' : displayScore}
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase">
              {isPointless && <Award className="w-3.5 h-3.5 text-[#FFE47A] shrink-0" />}
              {isWrong && <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
              {isStopped && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
              <span className="truncate">{statusText}</span>
            </div>
          </div>
        </div>

        {/* Iconic Vertical 100-to-0 LED Column */}
        <div className="flex items-stretch justify-center gap-2.5 flex-1 min-h-[210px] max-h-[310px] py-1">
          {/* Scale Ruler */}
          <div className="flex flex-col justify-between text-[10px] font-pl-mono text-blue-300/70 py-0.5 select-none text-right w-6">
            <span>100</span>
            <span>75</span>
            <span>50</span>
            <span>25</span>
            <span className="text-[#FFE47A] font-bold">0</span>
          </div>

          {/* Segmented Illuminated Bar */}
          <div className="relative w-16 sm:w-20 rounded-xl bg-[#06091B] border border-blue-400/30 p-1.5 flex flex-col justify-between gap-[3px] overflow-hidden shadow-inner">
            {Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => {
              // idx 0 is top (100), idx 24 is bottom (4..1)
              const segFromBottom = TOTAL_SEGMENTS - idx;
              const isLit = segFromBottom <= litSegments;

              let barClass = 'bg-slate-800/45';
              if (isWrong) {
                barClass = 'bg-gradient-to-r from-red-700 via-red-500 to-red-700 shadow-[0_0_8px_rgba(239,68,68,0.55)]';
              } else if (isPointless) {
                barClass = 'bg-amber-400/20 border border-amber-300/20';
              } else if (isLit) {
                if (segFromBottom <= 4) {
                  barClass = 'bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.65)]';
                } else if (segFromBottom <= 12) {
                  barClass = 'bg-gradient-to-r from-blue-500 via-sky-400 to-blue-500 shadow-[0_0_6px_rgba(56,189,248,0.45)]';
                } else {
                  barClass = 'bg-gradient-to-r from-indigo-600 via-blue-500 to-indigo-600';
                }
              }

              return (
                <div
                  key={idx}
                  className={`flex-1 rounded-[3px] transition-colors duration-75 ${barClass}`}
                />
              );
            })}

            {/* Giant Red X inside column on Wrong */}
            {isWrong && (
              <div className="absolute inset-0 flex items-center justify-center bg-red-950/55 animate-pl-strike">
                <span className="font-pl-display text-6xl font-bold text-red-400 drop-shadow-[0_0_16px_rgba(239,68,68,0.9)]">
                  X
                </span>
              </div>
            )}

            {/* Golden Pointless Zero Beam at Base */}
            {isPointless && (
              <div className="absolute inset-x-1 bottom-1 py-1.5 rounded-lg bg-gradient-to-r from-[#D97706] via-[#F6C915] to-[#D97706] text-[#1A0D00] text-center font-pl-display font-bold text-sm tracking-wider uppercase shadow-[0_0_24px_rgba(246,201,21,0.9)]">
                ZERO
              </div>
            )}
          </div>
        </div>

        {/* Active Contestant & Guess Readout */}
        <div className="rounded-xl bg-[#070B22]/90 border border-white/10 px-3 py-2.5 min-h-[76px] flex flex-col justify-center">
          {reveal ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] text-blue-200/80">
                <span className="font-bold truncate">{reveal.contestantName}</span>
                {reveal.clueText && (
                  <span className="font-pl-mono text-[10px] text-amber-300 truncate max-w-[100px]">
                    {reveal.clueText}
                  </span>
                )}
              </div>
              <p className="font-pl-display text-base sm:text-lg font-bold tracking-wide text-white truncate">
                “{reveal.guess || 'No Answer'}”
              </p>
              {reveal.matchedAnswerText && !isCounting && (
                <p className="text-[11px] text-cyan-300 truncate">
                  Matched: {reveal.matchedAnswerText}
                </p>
              )}
              {reveal.fact && !isCounting && (
                <p className="text-[11px] text-amber-200/90 leading-snug pt-0.5 line-clamp-2">
                  {reveal.fact}
                </p>
              )}
            </div>
          ) : (
            <div className="text-center text-xs text-blue-200/70 space-y-1">
              <div className="flex items-center justify-center gap-1 text-[#FFE47A] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Aim for Zero</span>
              </div>
              <p className="text-[11px] leading-snug">
                Lower scores drop further down the column. Wrong answers lock at 100.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
