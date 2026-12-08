import React from 'react';
import { ArrowRight, Award, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import type { Contestant, FinalGuessSlot, PointlessQuestion } from '../types/game';

const TROPHY_IMG = '/src/assets/images/pointless_trophy_award_1796744154564.jpg';

/* 1. Dramatic Red X Wrong Answer Slam Overlay */
export const RedXOverlay: React.FC<{
  visible: boolean;
  label?: string;
}> = ({ visible, label = 'INCORRECT · 100 POINTS' }) => {
  if (!visible) return null;
  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center bg-red-950/35 backdrop-blur-[1px]"
      aria-live="assertive"
    >
      <div className="animate-pl-strike flex flex-col items-center gap-3">
        <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-gradient-to-b from-red-600 to-red-800 border-4 border-red-200 shadow-[0_0_65px_rgba(220,38,38,0.85)] flex items-center justify-center">
          <X className="w-24 h-24 sm:w-28 sm:h-28 text-white stroke-[3.5]" />
        </div>
        <div className="px-5 py-1.5 rounded-xl bg-[#1A040A]/92 border border-red-400/70 font-pl-display text-xl sm:text-2xl font-bold tracking-wider uppercase text-red-100">
          {label}
        </div>
      </div>
    </div>
  );
};

/* 2. End-of-Round Elimination Modal */
interface EliminationModalProps {
  open: boolean;
  roundNumber: number;
  eliminated: Contestant[];
  advancing: Contestant[];
  question: PointlessQuestion | null;
  nextRoundTitle: string;
  onContinue: () => void;
}

export const EliminationModal: React.FC<EliminationModalProps> = ({
  open,
  roundNumber,
  eliminated,
  advancing,
  question,
  nextRoundTitle,
  onContinue,
}) => {
  if (!open) return null;
  const pointlessList = question?.answers.filter((a) => a.score === 0) ?? [];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="pl-gold-bezel rounded-2xl p-[3px] w-full max-w-xl pl-pop-in">
        <div className="bg-gradient-to-b from-[#171E54] via-[#10133A] to-[#090B24] rounded-[13px] p-6 text-white space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#FFE47A]">
              End of Round {roundNumber}
            </p>
            <h2 className="font-pl-display text-3xl font-bold uppercase tracking-wide">
              High Score Elimination
            </h2>
          </div>

          <div className="rounded-xl bg-red-950/45 border border-red-400/45 p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-red-200">
              Leaving the Studio
            </p>
            {eliminated.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3">
                <span className="font-bold text-base text-white">{c.name}</span>
                <span className="font-pl-mono text-lg font-extrabold text-red-300 tabular-nums">
                  {c.roundScore} pts
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Advancing to {nextRoundTitle}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {advancing.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg bg-[#0B102E] border border-blue-400/25 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-sm font-semibold truncate">{c.name}</span>
                  <span className="font-pl-mono text-sm font-bold text-cyan-200 tabular-nums">
                    {c.roundScore} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          {pointlessList.length > 0 && (
            <div className="rounded-xl bg-[#0B0E26] border border-[#F6C915]/30 p-3.5 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFE47A]">
                Pointless (0-Point) Answers This Round
              </p>
              <p className="text-sm text-blue-100 leading-relaxed">
                {pointlessList.map((a) => a.text).join(' · ')}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#F6C915] to-[#E5A90A] hover:from-[#FFE066] hover:to-[#F6C915] text-[#1A0E00] font-pl-display text-lg font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <span>Continue to {nextRoundTitle}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* 3. Final Category Pick Modal (Choose 1 of 3 Final Categories!) */
interface FinalCategoryModalProps {
  open: boolean;
  champion: Contestant | null;
  jackpot: number;
  choices: PointlessQuestion[];
  onPickCategory: (questionId: string) => void;
}

export const FinalCategoryModal: React.FC<FinalCategoryModalProps> = ({
  open,
  champion,
  jackpot,
  choices,
  onPickCategory,
}) => {
  if (!open || !champion) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="pl-gold-bezel rounded-2xl p-[3px] w-full max-w-2xl pl-pop-in">
        <div className="bg-gradient-to-b from-[#172059] via-[#10143C] to-[#090B24] rounded-[13px] p-6 text-white space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-4 border-b border-white/12 pb-4">
            <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#F6C915]/55 bg-[#080B20] shrink-0">
              <img
                src={TROPHY_IMG}
                alt="Pointless Studio Trophy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-center sm:text-left space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#FFE47A]">
                The Jackpot Final · Playing for £{jackpot.toLocaleString()}
              </p>
              <h2 className="font-pl-display text-3xl font-bold uppercase tracking-wide">
                {champion.name} — Choose Your Final Category
              </h2>
              <p className="text-sm text-blue-200/85">
                Pick one category below. You will have 3 answers to find just ONE Pointless (0-point) answer!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {choices.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onPickCategory(q.id)}
                className="group w-full text-left rounded-xl border border-blue-400/35 hover:border-[#F6C915] bg-[#0D133B] hover:bg-[#192466] px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-all"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Option {idx + 1} · {q.category}
                  </p>
                  <p className="font-pl-display text-xl sm:text-2xl font-bold text-white group-hover:text-[#FFE47A] transition-colors">
                    {q.title}
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 text-blue-300 group-hover:text-[#FFE47A] group-hover:translate-x-1 transition-all shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 4. Grand Finale / Game Over Celebration Modal */
interface GameOverModalProps {
  open: boolean;
  champion: Contestant | null;
  jackpot: number;
  jackpotWon: boolean;
  finalSlots: FinalGuessSlot[];
  finalQuestion: PointlessQuestion | null;
  onPlayAgain: () => void;
  onReturnToSetup: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  champion,
  jackpot,
  jackpotWon,
  finalSlots,
  finalQuestion,
  onPlayAgain,
  onReturnToSetup,
}) => {
  if (!open || !champion) return null;

  const pointlessAnswers = finalQuestion?.answers.filter((a) => a.score === 0) ?? [];

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="pl-gold-bezel rounded-2xl p-[3px] w-full max-w-2xl pl-pop-in">
        <div className="bg-gradient-to-b from-[#1A225C] via-[#10133C] to-[#080A20] rounded-[13px] p-6 sm:p-7 text-white space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div
              className={`w-28 h-28 rounded-2xl overflow-hidden border-2 bg-[#070A1D] shrink-0 ${
                jackpotWon ? 'border-[#F6C915] pl-pointless-glow' : 'border-blue-400/50'
              }`}
            >
              <img
                src={TROPHY_IMG}
                alt="Pointless Trophy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="text-center sm:text-left space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#FFE47A]">
                {jackpotWon ? <Sparkles className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
                <span>{jackpotWon ? 'POINTLESS JACKPOT WINNER!' : 'SHOW CHAMPION · TROPHY WINNER'}</span>
              </div>
              <h2 className="font-pl-display text-3xl sm:text-4xl font-bold uppercase tracking-wide">
                {jackpotWon
                  ? `${champion.name} Wins £${jackpot.toLocaleString()}!`
                  : `So Close, ${champion.name}!`}
              </h2>
              <p className="text-sm text-blue-200/85">
                {jackpotWon
                  ? 'You found a genuine 0-point Pointless answer in the Final and take home the Jackpot and the coveted Pointless Trophy!'
                  : `You still take home the Pointless Trophy, and the £${jackpot.toLocaleString()} Jackpot rolls over to the next show!`}
              </p>
            </div>
          </div>

          {/* Final 3 Answers Recap */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {finalSlots.map((slot) => (
              <div
                key={slot.index}
                className={`rounded-xl border p-3 ${
                  slot.isPointless
                    ? 'bg-amber-500/20 border-[#F6C915]'
                    : !slot.isCorrect
                      ? 'bg-red-950/45 border-red-400/50'
                      : 'bg-[#0C1236] border-cyan-400/35'
                }`}
              >
                <p className="text-[11px] font-bold uppercase text-blue-200/75">
                  Answer {slot.index + 1}
                </p>
                <p className="font-bold text-sm text-white truncate mt-0.5">
                  {slot.guess || 'No Answer'}
                </p>
                <p
                  className={`font-pl-mono text-base font-extrabold mt-1 tabular-nums ${
                    slot.isPointless
                      ? 'text-[#FFE47A]'
                      : !slot.isCorrect
                        ? 'text-red-300'
                        : 'text-cyan-300'
                  }`}
                >
                  {slot.isPointless
                    ? '0 · POINTLESS'
                    : !slot.isCorrect
                      ? '100 · WRONG'
                      : `${slot.score} pts`}
                </p>
              </div>
            ))}
          </div>

          {pointlessAnswers.length > 0 && (
            <div className="rounded-xl bg-[#0A0E26] border border-[#F6C915]/35 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE47A]">
                <Award className="w-3.5 h-3.5" />
                <span>Pointless Answers for “{finalQuestion?.title}”</span>
              </div>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                {pointlessAnswers.map((a) => a.text).join(' · ')}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#F6C915] to-[#E5A90A] hover:from-[#FFE066] hover:to-[#F6C915] text-[#1A0E00] font-pl-display text-lg font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play New Show</span>
            </button>
            <button
              type="button"
              onClick={onReturnToSetup}
              className="w-full sm:w-auto py-3 px-5 rounded-xl bg-[#182159] hover:bg-[#222F78] border border-blue-400/35 text-white text-sm font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              Studio Setup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
