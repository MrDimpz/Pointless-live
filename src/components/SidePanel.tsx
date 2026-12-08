import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Crown,
  MessageSquare,
  Send,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  Contestant,
  FeedSubmission,
  GameMode,
  GamePhase,
  HallOfFameEntry,
  PointlessAnswer,
} from '../types/game';

interface SidePanelProps {
  mode: GameMode;
  phase: GamePhase;
  contestants: Contestant[];
  submissions: FeedSubmission[];
  hofEntries: HallOfFameEntry[];
  humanContestant: Contestant | undefined;
  selectedClue: PointlessAnswer | null;
  requiresClueSelection: boolean;
  isFinalistHumanOrHost: boolean;
  roomCode: string | null;
  darkMode: boolean;
  onHumanSubmit: (guess: string) => void;
  onHostSubmitSingle: (contestantId: string, guess: string) => void;
  onHostSubmitBulk: (rawText: string) => number;
  onSubmitFinalAnswers: (answers: [string, string, string]) => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  mode,
  phase,
  contestants,
  submissions,
  hofEntries,
  humanContestant,
  selectedClue,
  requiresClueSelection,
  isFinalistHumanOrHost,
  roomCode,
  darkMode,
  onHumanSubmit,
  onHostSubmitSingle,
  onHostSubmitBulk,
  onSubmitFinalAnswers,
}) => {
  const [lbTab, setLbTab] = useState<'session' | 'hof'>('session');
  const [guessInput, setGuessInput] = useState('');
  const [hostTargetId, setHostTargetId] = useState<string>('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);
  const [finalAns, setFinalAns] = useState<[string, string, string]>(['', '', '']);
  const feedScrollRef = useRef<HTMLDivElement | null>(null);

  const activeContestants = contestants.filter((c) => !c.eliminated);

  useEffect(() => {
    if (activeContestants.length > 0 && !activeContestants.some((c) => c.id === hostTargetId)) {
      const nextPending = activeContestants.find((c) => !c.hasSubmitted) ?? activeContestants[0];
      setHostTargetId(nextPending.id);
    }
  }, [activeContestants, hostTargetId]);

  useEffect(() => {
    const el = feedScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [submissions.length]);

  useEffect(() => {
    if (phase === 'FINAL_GUESSING') {
      setFinalAns(['', '', '']);
    }
  }, [phase]);

  const handleRegularSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessInput.trim();
    if (!cleaned || phase !== 'GUESSING') return;
    if (mode === 'host') {
      const targetId = hostTargetId || activeContestants[0]?.id;
      if (targetId) {
        onHostSubmitSingle(targetId, cleaned);
        // Auto-advance selector to next contestant who hasn't submitted
        const nextUnsubmitted = activeContestants.find(
          (c) => c.id !== targetId && !c.hasSubmitted
        );
        if (nextUnsubmitted) setHostTargetId(nextUnsubmitted.id);
      }
    } else {
      onHumanSubmit(cleaned);
    }
    setGuessInput('');
  };

  const handleBulk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkText.trim() || phase !== 'GUESSING') return;
    const count = onHostSubmitBulk(bulkText);
    setBulkText('');
    setBulkFeedback(`Locked in ${count} ${count === 1 ? 'answer' : 'answers'}`);
    setTimeout(() => setBulkFeedback(null), 2400);
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'FINAL_GUESSING') return;
    onSubmitFinalAnswers([finalAns[0].trim(), finalAns[1].trim(), finalAns[2].trim()]);
  };

  const sortedSession = [...contestants].sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if (a.roundScore !== b.roundScore) return a.roundScore - b.roundScore;
    return a.totalScore - b.totalScore;
  });

  const cardSurface = darkMode
    ? 'bg-[#0E1336]/92 border-[#F6C915]/25 text-white'
    : 'bg-white border-slate-200 text-slate-900 shadow-xs';
  const subHeaderBg = darkMode
    ? 'bg-[#090D26] border-white/10'
    : 'bg-slate-50 border-slate-200';

  const canHumanGuessNow =
    phase === 'GUESSING' &&
    Boolean(humanContestant && !humanContestant.eliminated && !humanContestant.hasSubmitted);

  return (
    <aside className={`rounded-2xl border flex flex-col overflow-hidden h-full min-h-[540px] ${cardSurface}`}>
      {/* Top Panel: Studio Answer Feed */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className={`flex items-center justify-between px-4 py-2.5 border-b shrink-0 ${subHeaderBg}`}>
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
            <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
            <span>Studio Answer Feed</span>
          </div>
          <span className="font-pl-mono text-xs opacity-75 tabular-nums">
            {submissions.length} logged
          </span>
        </div>

        <div
          ref={feedScrollRef}
          className="flex-1 overflow-y-auto pl-scroll px-3.5 py-2.5 space-y-2 min-h-[150px] max-h-[250px]"
        >
          {submissions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6 opacity-75">
              <MessageSquare className="w-6 h-6 mb-2 text-blue-400" />
              <p className="text-xs font-bold">
                {phase === 'GUESSING'
                  ? 'Submit your lowest-scoring answer below!'
                  : phase === 'FINAL_GUESSING'
                    ? 'Lock in 3 answers before the clock hits zero.'
                    : 'Waiting for the next pass'}
              </p>
              {mode === 'live' && roomCode && (
                <p className="text-[11px] mt-1">
                  Players can join with room code <strong className="font-pl-mono text-[#F6C915]">{roomCode}</strong>
                </p>
              )}
            </div>
          ) : (
            submissions.map((sub) => (
              <div
                key={sub.id}
                className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                  sub.status === 'pointless'
                    ? 'bg-amber-500/15 border-[#F6C915]/70'
                    : sub.status === 'wrong' || sub.status === 'duplicate'
                      ? darkMode
                        ? 'bg-red-950/35 border-red-400/35'
                        : 'bg-red-50 border-red-200'
                      : sub.status === 'correct'
                        ? darkMode
                          ? 'bg-cyan-950/30 border-cyan-400/35'
                          : 'bg-cyan-50 border-cyan-200'
                        : darkMode
                          ? 'bg-[#141A47]/80 border-white/10'
                          : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold truncate">{sub.contestantName}</span>
                    {sub.clueText && (
                      <span className="text-[10px] opacity-70 truncate">({sub.clueText})</span>
                    )}
                  </div>
                  <p className="opacity-85 truncate">“{sub.guess}”</p>
                </div>
                <span
                  className={`font-pl-mono font-extrabold text-xs px-2 py-0.5 rounded shrink-0 tabular-nums ${
                    sub.status === 'pointless'
                      ? 'bg-[#F6C915] text-[#1A0D00]'
                      : sub.status === 'wrong' || sub.status === 'duplicate'
                        ? 'text-red-400'
                        : sub.status === 'correct'
                          ? 'text-cyan-400'
                          : 'opacity-70'
                  }`}
                >
                  {sub.status === 'pending'
                    ? 'LOCKED'
                    : sub.status === 'pointless'
                      ? '0 · ZERO'
                      : sub.status === 'duplicate'
                        ? 'DUP · 100'
                        : sub.score ?? 100}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Interactive Answer Submission Controls */}
        <div className={`p-3.5 border-t space-y-2.5 shrink-0 ${subHeaderBg}`}>
          {/* FINAL 3-ANSWER FORM */}
          {phase === 'FINAL_GUESSING' && isFinalistHumanOrHost ? (
            <form onSubmit={handleFinalSubmit} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F6C915]">
                Lock In 3 Final Answers
              </p>
              {[0, 1, 2].map((idx) => (
                <input
                  key={idx}
                  type="text"
                  value={finalAns[idx]}
                  onChange={(e) => {
                    const next: [string, string, string] = [...finalAns] as [string, string, string];
                    next[idx] = e.target.value;
                    setFinalAns(next);
                  }}
                  placeholder={`Final Answer #${idx + 1}`}
                  className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#F6C915] ${
                    darkMode
                      ? 'bg-[#121842] border-blue-400/30 text-white placeholder:text-blue-200/45'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              ))}
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#F6C915] hover:bg-[#FFE066] text-[#1A0D00] font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                Lock In All 3 &amp; Start Tower Reveal
              </button>
            </form>
          ) : phase === 'GUESSING' && (mode === 'host' || canHumanGuessNow) ? (
            <div className="space-y-2">
              {requiresClueSelection && (
                <div className="text-[11px] font-semibold flex items-center justify-between gap-2">
                  <span className="opacity-80">Selected Board Clue:</span>
                  <span className="text-[#F6C915] font-bold truncate max-w-[170px]">
                    {selectedClue ? selectedClue.clue : 'Tap a tile on the board'}
                  </span>
                </div>
              )}

              {mode === 'host' && (
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={hostTargetId}
                    onChange={(e) => setHostTargetId(e.target.value)}
                    aria-label="Select podium to submit answer for"
                    className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:border-[#F6C915] ${
                      darkMode
                        ? 'bg-[#121842] border-blue-400/30 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    {activeContestants.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.hasSubmitted ? '(Locked)' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setBulkOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      darkMode
                        ? 'bg-[#161E52] border-blue-400/30 text-blue-100 hover:border-[#F6C915]'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>Bulk</span>
                  </button>
                </div>
              )}

              {!bulkOpen ? (
                <form onSubmit={handleRegularSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={guessInput}
                    onChange={(e) => setGuessInput(e.target.value)}
                    placeholder={
                      requiresClueSelection && !selectedClue
                        ? 'Select a clue tile first, or type answer...'
                        : 'Type your obscure answer...'
                    }
                    className={`flex-1 min-w-0 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#F6C915] ${
                      darkMode
                        ? 'bg-[#121842] border-blue-400/30 text-white placeholder:text-blue-200/45'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={!guessInput.trim()}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-[#F6C915] hover:bg-[#FFE066] disabled:opacity-45 text-[#1A0D00] text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Lock</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleBulk} className="space-y-1.5">
                  <textarea
                    rows={3}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={'One per line: Podium 1: Montenegro\nPodium 2: Albania'}
                    className={`w-full rounded-lg border p-2 text-xs focus:outline-none focus:border-[#F6C915] ${
                      darkMode
                        ? 'bg-[#121842] border-blue-400/30 text-white placeholder:text-blue-200/45'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-emerald-400 font-semibold">
                      {bulkFeedback ?? 'Format: Name: Answer'}
                    </span>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#F6C915] text-[#1A0D00] text-xs font-bold cursor-pointer"
                    >
                      Import Answers
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 py-1.5 text-xs font-semibold opacity-80">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                {phase === 'GUESSING' && humanContestant?.hasSubmitted
                  ? 'Your answer is locked in — awaiting the column!'
                  : phase === 'REVEALING' || phase === 'FINAL_REVEALING'
                    ? 'Watch the Pointless Column!'
                    : phase === 'FINAL_GUESSING'
                      ? 'Waiting for finalist to lock in 3 answers...'
                      : 'Submissions closed for this step.'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Panel: Session Standings & Hall of Fame (Feud Live Pattern) */}
      <div className="border-t border-white/10 flex flex-col">
        <div className={`flex items-center justify-between px-3 py-2 border-b ${subHeaderBg}`}>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/20">
            <button
              type="button"
              onClick={() => setLbTab('session')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                lbTab === 'session'
                  ? 'bg-[#223082] text-[#FFE47A]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Standings</span>
            </button>
            <button
              type="button"
              onClick={() => setLbTab('hof')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                lbTab === 'hof'
                  ? 'bg-[#223082] text-[#FFE47A]'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Hall of Fame</span>
            </button>
          </div>
          <span className="text-[11px] opacity-70">Lowest wins</span>
        </div>

        <div className="p-3 space-y-1.5 max-h-[195px] overflow-y-auto pl-scroll">
          {lbTab === 'session' ? (
            sortedSession.map((c, idx) => (
              <div
                key={c.id}
                className={`rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs ${
                  c.eliminated
                    ? 'opacity-45'
                    : idx === 0
                      ? darkMode
                        ? 'bg-emerald-500/12 border border-emerald-400/25'
                        : 'bg-emerald-50 border border-emerald-200'
                      : darkMode
                        ? 'bg-[#121840]/60'
                        : 'bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-pl-mono font-bold opacity-65 w-4">{idx + 1}.</span>
                  <span className="font-bold truncate">{c.name}</span>
                  {c.pointlessCount > 0 && (
                    <Award className="w-3.5 h-3.5 text-[#F6C915] shrink-0" />
                  )}
                </div>
                <span className="font-pl-mono font-extrabold tabular-nums shrink-0">
                  {c.eliminated ? 'OUT' : `${c.roundScore} pts`}
                </span>
              </div>
            ))
          ) : hofEntries.length === 0 ? (
            <p className="text-xs text-center opacity-70 py-5">
              Complete a show to record Trophies, Pointless answers, and Jackpots won!
            </p>
          ) : (
            hofEntries.slice(0, 8).map((entry, idx) => (
              <div
                key={entry.name}
                className={`rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs ${
                  darkMode ? 'bg-[#121840]/60' : 'bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {idx === 0 ? (
                    <Crown className="w-3.5 h-3.5 text-[#F6C915] shrink-0" />
                  ) : (
                    <span className="font-pl-mono opacity-65 w-4">{idx + 1}.</span>
                  )}
                  <span className="font-bold truncate">{entry.name}</span>
                </div>
                <div className="flex items-center gap-2 font-pl-mono text-[11px] shrink-0">
                  <span className="text-[#F6C915] font-bold">
                    £{entry.totalJackpotWon.toLocaleString()}
                  </span>
                  <span className="opacity-70">{entry.trophies}T</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};
