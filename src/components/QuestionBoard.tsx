import React from 'react';
import { Award, Check, HelpCircle, Lock, Sparkles, X } from 'lucide-react';
import type {
  BoardTileState,
  FinalGuessSlot,
  GamePhase,
  PointlessAnswer,
  PointlessQuestion,
} from '../types/game';

interface QuestionBoardProps {
  question: PointlessQuestion | null;
  phase: GamePhase;
  roundLabel: string;
  passNumber: number;
  boardTiles: BoardTileState[];
  selectedClueId: string | null;
  onSelectClue: (clueId: string) => void;
  claimedOpenAnswers: Array<{
    answer: PointlessAnswer;
    contestantName: string;
    avatarColor: string;
  }>;
  showPointlessSummary: boolean;
  finalSlots: FinalGuessSlot[];
  activeFinalRevealIdx: number | null;
  onHostRevealTile?: (answerId: string) => void;
}

export const QuestionBoard: React.FC<QuestionBoardProps> = ({
  question,
  phase,
  roundLabel,
  passNumber,
  boardTiles,
  selectedClueId,
  onSelectClue,
  claimedOpenAnswers,
  showPointlessSummary,
  finalSlots,
  activeFinalRevealIdx,
  onHostRevealTile,
}) => {
  const bulbIndices = Array.from({ length: 18 }, (_, i) => i);

  if (!question) {
    return null;
  }

  const pointlessAnswers = question.answers.filter((a) => a.score === 0);
  const lowestAnswers = [...question.answers].sort((a, b) => a.score - b.score).slice(0, 6);
  const isBoardMode = question.kind === 'BOARD' || question.kind === 'HEAD_TO_HEAD';
  const isFinalMode = question.kind === 'FINAL';

  return (
    <div className="w-full h-full flex flex-col">
      {/* Signature Brushed Gold Broadcast Bezel (Feud Live studio template) */}
      <div className="pl-gold-bezel rounded-2xl p-[3px] sm:p-1 flex-1 flex flex-col">
        <div className="bg-gradient-to-b from-[#151D4F] via-[#0F1338] to-[#0A0C24] rounded-[14px] relative overflow-hidden px-4 py-3.5 sm:px-5 sm:py-4 flex-1 flex flex-col justify-between gap-3.5 text-white">
          {/* Top Marquee Bulbs */}
          <div className="flex items-center justify-between px-1" aria-hidden="true">
            {bulbIndices.map((idx) => (
              <span
                key={`top-bulb-${idx}`}
                className={`w-1.5 h-1.5 rounded-full bg-[#FFE47A] shadow-[0_0_8px_#F6C915] ${
                  idx % 2 === 0 ? 'pl-studio-bulb' : 'pl-studio-bulb-alt'
                }`}
              />
            ))}
          </div>

          {/* Question Metadata & Prompt Header */}
          <div className="space-y-1.5 border-b border-white/12 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-200/85">
              <div className="flex items-center gap-2 font-semibold">
                <span className="text-[#FFE47A]">{roundLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{question.category}</span>
                {!isFinalMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {question.kind === 'HEAD_TO_HEAD'
                        ? `Question ${passNumber}`
                        : `Pass ${passNumber} of 2`}
                    </span>
                  </>
                )}
              </div>
              <span className="font-pl-mono text-[11px] text-cyan-300">
                {pointlessAnswers.length} Pointless{' '}
                {pointlessAnswers.length === 1 ? 'answer' : 'answers'} hidden
              </span>
            </div>

            <h2 className="font-pl-display text-2xl sm:text-3xl font-bold tracking-wide text-white leading-tight text-balance">
              {question.prompt}
            </h2>
            <p className="text-xs sm:text-sm text-blue-200/80 leading-relaxed">
              {question.surveyLine}
            </p>
          </div>

          {/* BOARD / HEAD-TO-HEAD CLUE GRID (3D Flip Tiles!) */}
          {isBoardMode && (
            <div className="flex-1 flex flex-col justify-center gap-2.5">
              <div className="flex items-center justify-between text-xs text-blue-200/80">
                <span>
                  {phase === 'GUESSING'
                    ? 'Select any unrevealed clue below, then enter your answer.'
                    : 'Revealed board scores — lowest score wins!'}
                </span>
                <span className="font-pl-mono tabular-nums">
                  {boardTiles.filter((t) => t.revealed).length}/{boardTiles.length} revealed
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {boardTiles.map((tile, idx) => {
                  const isSelected = selectedClueId === tile.answer.id && !tile.revealed;
                  const isPointlessTile = tile.answer.score === 0;
                  const canSelect = phase === 'GUESSING' && !tile.revealed;

                  return (
                    <div
                      key={tile.answer.id}
                      className="pl-tile-perspective h-[78px] sm:h-[84px]"
                    >
                      <div className={`pl-tile-inner ${tile.revealed ? 'is-flipped' : ''}`}>
                        {/* Front: Clue Face */}
                        <button
                          type="button"
                          disabled={!canSelect && !onHostRevealTile}
                          onClick={() => {
                            if (canSelect) {
                              onSelectClue(tile.answer.id);
                            } else if (onHostRevealTile && !tile.revealed) {
                              onHostRevealTile(tile.answer.id);
                            }
                          }}
                          className={`pl-tile-face pl-tile-front w-full h-full rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-all ${
                            isSelected
                              ? 'border-[#F6C915] ring-2 ring-[#F6C915]/50 cursor-pointer'
                              : canSelect
                                ? 'border-blue-400/35 hover:border-[#FFE47A]/80 cursor-pointer'
                                : 'border-blue-400/20 cursor-default'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-pl-mono text-[11px] font-bold text-blue-300/80">
                                #{idx + 1}
                              </span>
                              {tile.answer.clueHint && (
                                <span className="text-[11px] text-blue-200/70 truncate">
                                  {tile.answer.clueHint}
                                </span>
                              )}
                            </div>
                            <p className="font-pl-display text-lg sm:text-xl font-bold tracking-wide text-white truncate mt-0.5">
                              {tile.answer.clue || tile.answer.text}
                            </p>
                          </div>
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                              isSelected
                                ? 'bg-[#F6C915] border-[#FFF0A6] text-[#1A0E00]'
                                : 'bg-[#090E29] border-blue-400/30 text-blue-200'
                            }`}
                          >
                            {isSelected ? (
                              <Check className="w-4 h-4 stroke-[3]" />
                            ) : (
                              <HelpCircle className="w-4 h-4" />
                            )}
                          </div>
                        </button>

                        {/* Back: Revealed Answer + Score */}
                        <div
                          className={`pl-tile-face pl-tile-back w-full h-full rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2.5 ${
                            isPointlessTile
                              ? 'pl-tile-pointless border-[#F6C915]'
                              : tile.missedReveal
                                ? 'bg-[#121736] border-white/15 opacity-85'
                                : 'pl-tile-revealed border-cyan-400/60'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] text-blue-200/85 truncate">
                              <span className="truncate">{tile.answer.clue}</span>
                              {tile.claimedByName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-bold text-[#FFE47A] truncate">
                                    {tile.claimedByName}
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="font-pl-display text-lg font-bold tracking-wide text-white truncate">
                              {tile.answer.text}
                            </p>
                          </div>

                          <div
                            className={`min-w-[54px] h-11 px-2 rounded-lg flex flex-col items-center justify-center border shrink-0 ${
                              isPointlessTile
                                ? 'bg-[#F6C915] border-[#FFF5BF] text-[#1A0D00]'
                                : 'bg-[#080D26] border-cyan-400/45 text-cyan-100'
                            }`}
                          >
                            <span className="font-pl-mono text-lg font-extrabold leading-none">
                              {tile.answer.score}
                            </span>
                            {isPointlessTile && (
                              <span className="text-[8px] font-extrabold uppercase tracking-wider leading-none mt-0.5">
                                ZERO
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* OPEN CATEGORY STAGE (Round 1) */}
          {question.kind === 'OPEN' && (
            <div className="flex-1 flex flex-col justify-between gap-3">
              {/* Claimed Answers So Far */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-blue-200/80">
                  <span className="font-semibold">Answers Given This Round (Cannot Be Repeated)</span>
                  <span className="font-pl-mono tabular-nums">
                    {claimedOpenAnswers.length} claimed
                  </span>
                </div>

                {claimedOpenAnswers.length === 0 ? (
                  <div className="rounded-xl border border-blue-400/20 bg-[#0A0E2B]/75 px-4 py-6 text-center text-sm text-blue-200/75">
                    No valid answers revealed yet. Think beyond the obvious — aim for the most obscure correct answer you know.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[195px] overflow-y-auto pl-scroll pr-1">
                    {[...claimedOpenAnswers]
                      .sort((a, b) => a.answer.score - b.answer.score)
                      .map((entry) => {
                        const isZero = entry.answer.score === 0;
                        return (
                          <div
                            key={`${entry.answer.id}-${entry.contestantName}`}
                            className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 pl-pop-in ${
                              isZero
                                ? 'bg-amber-500/15 border-[#F6C915]'
                                : 'bg-[#121944] border-blue-400/30'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-white truncate">
                                {entry.answer.text}
                              </p>
                              <p className="text-[11px] text-blue-200/75 truncate">
                                {entry.contestantName}
                              </p>
                            </div>
                            <span
                              className={`font-pl-mono text-sm font-extrabold px-2.5 py-1 rounded-lg tabular-nums shrink-0 ${
                                isZero
                                  ? 'bg-[#F6C915] text-[#1A0D00]'
                                  : 'bg-[#080C24] text-cyan-200 border border-cyan-400/30'
                              }`}
                            >
                              {entry.answer.score}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Co-Host Desk Reveal (Shown during Pass Summary / Elimination) */}
              {showPointlessSummary && (
                <div className="rounded-xl border border-[#F6C915]/45 bg-[#120E2E]/95 p-3.5 space-y-2.5 pl-pop-in">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#FFE47A]">
                      <Award className="w-4 h-4" />
                      <span>Co-Host Desk · Lowest &amp; Pointless Answers</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {lowestAnswers.map((ans) => (
                      <div
                        key={ans.id}
                        className={`rounded-lg px-2.5 py-1.5 border flex items-center justify-between gap-1.5 ${
                          ans.score === 0
                            ? 'bg-amber-500/15 border-[#F6C915]/70 text-[#FFE47A]'
                            : 'bg-[#0A0E28] border-white/10 text-blue-100'
                        }`}
                      >
                        <span className="text-xs font-bold truncate">{ans.text}</span>
                        <span className="font-pl-mono text-xs font-extrabold tabular-nums shrink-0">
                          {ans.score}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-blue-200/85 leading-relaxed">{question.cohostNote}</p>
                </div>
              )}
            </div>
          )}

          {/* JACKPOT FINAL 3-ANSWER BOARD */}
          {isFinalMode && (
            <div className="flex-1 flex flex-col justify-center gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {finalSlots.map((slot) => {
                  const isActive = activeFinalRevealIdx === slot.index;
                  const isZero = slot.revealed && slot.isPointless;
                  const isWrong = slot.revealed && !slot.isCorrect;

                  return (
                    <div
                      key={slot.index}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 min-h-[140px] transition-all ${
                        isZero
                          ? 'pl-tile-pointless border-[#F6C915] pl-pointless-glow'
                          : isWrong
                            ? 'bg-red-950/55 border-red-400/80'
                            : slot.revealed
                              ? 'pl-tile-revealed border-cyan-400/70'
                              : isActive
                                ? 'bg-[#1A2563] border-[#F6C915] ring-2 ring-[#F6C915]/40'
                                : 'bg-[#0C1236] border-blue-400/25'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-blue-200/80">
                        <span>Answer {slot.index + 1}</span>
                        {!slot.revealed && slot.guess && (
                          <Lock className="w-3.5 h-3.5 text-[#FFE47A]" />
                        )}
                        {isZero && <Sparkles className="w-4 h-4 text-[#FFE47A]" />}
                        {isWrong && <X className="w-4 h-4 text-red-400" />}
                      </div>

                      <div className="space-y-1">
                        <p className="font-pl-display text-xl font-bold tracking-wide text-white break-words">
                          {slot.guess ? slot.guess : 'Awaiting Answer...'}
                        </p>
                        {slot.revealed && slot.matchedAnswerText && (
                          <p className="text-xs text-cyan-200/90">
                            Matched: {slot.matchedAnswerText}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-blue-200/75">
                          {!slot.revealed
                            ? slot.guess
                              ? 'Locked in'
                              : 'Empty slot'
                            : isZero
                              ? 'POINTLESS!'
                              : isWrong
                                ? slot.isDuplicate
                                  ? 'Duplicate'
                                  : 'Incorrect'
                                : 'Correct'}
                        </span>
                        <span
                          className={`font-pl-mono text-lg font-extrabold tabular-nums ${
                            isZero
                              ? 'text-[#FFE47A]'
                              : isWrong
                                ? 'text-red-300'
                                : 'text-cyan-200'
                          }`}
                        >
                          {slot.revealed && slot.score !== null ? slot.score : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {phase === 'GAME_OVER' && (
                <div className="rounded-xl border border-[#F6C915]/40 bg-[#0B0F2B]/90 p-3 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#FFE47A]">
                    Jackpot-Winning Pointless Answers
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pointlessAnswers.map((ans) => (
                      <span
                        key={ans.id}
                        className="text-xs font-bold text-[#FFE47A] bg-amber-500/15 border border-[#F6C915]/45 px-2.5 py-1 rounded-lg"
                      >
                        {ans.text} (0)
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-blue-200/80">{question.cohostNote}</p>
                </div>
              )}
            </div>
          )}

          {/* Bottom Marquee Bulbs */}
          <div className="flex items-center justify-between px-1" aria-hidden="true">
            {bulbIndices.map((idx) => (
              <span
                key={`bot-bulb-${idx}`}
                className={`w-1.5 h-1.5 rounded-full bg-[#FFE47A] shadow-[0_0_8px_#F6C915] ${
                  idx % 2 === 1 ? 'pl-studio-bulb' : 'pl-studio-bulb-alt'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
