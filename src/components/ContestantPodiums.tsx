import React from 'react';
import { Award, CheckCircle2, Clock, ShieldAlert, Trophy } from 'lucide-react';
import type { Contestant, RoundKind } from '../types/game';

interface ContestantPodiumsProps {
  contestants: Contestant[];
  roundKind: RoundKind | null;
  activeRevealContestantId: string | null;
  darkMode: boolean;
}

export const ContestantPodiums: React.FC<ContestantPodiumsProps> = ({
  contestants,
  roundKind,
  activeRevealContestantId,
  darkMode,
}) => {
  const activePlayers = contestants.filter((c) => !c.eliminated);
  const maxActiveScore =
    activePlayers.length > 1 ? Math.max(...activePlayers.map((c) => c.roundScore)) : -1;
  const minActiveScore =
    activePlayers.length > 1 ? Math.min(...activePlayers.map((c) => c.roundScore)) : -1;
  const hasAnyScore = activePlayers.some((c) => c.roundScore > 0 || c.passHistory.length > 0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {contestants.map((c) => {
        const isRevealing = activeRevealContestantId === c.id;
        const isHighestDanger =
          !c.eliminated &&
          roundKind !== 'HEAD_TO_HEAD' &&
          roundKind !== 'FINAL' &&
          hasAnyScore &&
          maxActiveScore > minActiveScore &&
          c.roundScore === maxActiveScore;
        const isLowestLeader =
          !c.eliminated &&
          roundKind !== 'HEAD_TO_HEAD' &&
          roundKind !== 'FINAL' &&
          hasAnyScore &&
          c.roundScore === minActiveScore;

        const baseSurface = c.eliminated
          ? darkMode
            ? 'bg-[#0C0E22]/65 border-white/8 opacity-55'
            : 'bg-slate-100 border-slate-200 opacity-60'
          : isRevealing
            ? 'bg-gradient-to-b from-[#1E2E7A] to-[#12194A] border-[#F6C915] ring-2 ring-[#F6C915]/45 text-white'
            : isHighestDanger
              ? darkMode
                ? 'bg-red-950/45 border-red-400/65 text-white'
                : 'bg-red-50 border-red-300 text-red-950'
              : darkMode
                ? 'bg-[#121638]/92 border-blue-400/25 text-white'
                : 'bg-white border-slate-200 text-slate-900 shadow-xs';

        return (
          <div
            key={c.id}
            className={`rounded-xl border px-3.5 py-2.5 flex flex-col justify-between gap-2 transition-all ${baseSurface}`}
          >
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center font-pl-display font-bold text-xs text-white shrink-0"
                  style={{ backgroundColor: c.avatarColor }}
                >
                  {c.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold truncate">{c.name}</p>
                  <p
                    className={`text-[11px] truncate ${
                      isRevealing || darkMode ? 'text-blue-200/75' : 'text-slate-500'
                    }`}
                  >
                    {c.eliminated
                      ? `Eliminated R${c.eliminatedRound ?? 1}`
                      : c.isHuman
                        ? 'Your Podium'
                        : c.isRemote
                          ? 'Live Player'
                          : 'Studio Pair'}
                  </p>
                </div>
              </div>

              {/* Score Readout */}
              <div className="text-right shrink-0">
                {roundKind === 'HEAD_TO_HEAD' ? (
                  <div className="flex items-center gap-1 font-pl-mono font-extrabold text-base text-[#F6C915]">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{c.h2hWins}/2</span>
                  </div>
                ) : (
                  <div className="font-pl-mono text-xl font-extrabold leading-none tabular-nums">
                    {c.roundScore}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Status Line (Non-hue-only explicit text status) */}
            <div className="flex items-center justify-between gap-1.5 text-[11px] pt-1.5 border-t border-current/10">
              {c.eliminated ? (
                <span className="font-semibold opacity-80">Out of show</span>
              ) : isHighestDanger ? (
                <span className="inline-flex items-center gap-1 font-bold text-red-400">
                  <ShieldAlert className="w-3 h-3 shrink-0" />
                  <span>Highest · Danger</span>
                </span>
              ) : isLowestLeader ? (
                <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                  <Award className="w-3 h-3 shrink-0" />
                  <span>Lowest Score</span>
                </span>
              ) : c.hasSubmitted ? (
                <span className="inline-flex items-center gap-1 font-semibold text-cyan-400">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Locked In</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 opacity-75">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>Thinking...</span>
                </span>
              )}

              {c.pointlessCount > 0 && (
                <span className="font-pl-mono font-bold text-[#F6C915] shrink-0">
                  {c.pointlessCount}× ZERO
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
