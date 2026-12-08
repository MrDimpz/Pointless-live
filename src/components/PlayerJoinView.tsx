import React, { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Radio,
  Send,
  Trophy,
} from 'lucide-react';
import type { PublicRoomSnapshot } from '../types/game';

interface PlayerJoinViewProps {
  initialRoomCode?: string;
  onExitToHost: () => void;
  darkMode: boolean;
}

export const PlayerJoinView: React.FC<PlayerJoinViewProps> = ({
  initialRoomCode = '',
  onExitToHost,
  darkMode,
}) => {
  const [codeInput, setCodeInput] = useState(initialRoomCode.toUpperCase());
  const [nameInput, setNameInput] = useState('');
  const [joinedCode, setJoinedCode] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [snapshot, setSnapshot] = useState<PublicRoomSnapshot | null>(null);

  const [guessText, setGuessText] = useState('');
  const [selectedClueId, setSelectedClueId] = useState<string | null>(null);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);
  const [finalAnswers, setFinalAnswers] = useState<[string, string, string]>(['', '', '']);
  const [finalLocked, setFinalLocked] = useState(false);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io({ path: '/socket.io/', transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('room:state', (nextState: PublicRoomSnapshot) => {
      setSnapshot(nextState);
    });

    socket.on('room:kicked', () => {
      setJoinedCode(null);
      setPlayerId(null);
      setSnapshot(null);
      setJoinError('You were removed from the room by the host.');
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Reset local submission flags when a new pass or round begins
  useEffect(() => {
    if (snapshot?.phase === 'GUESSING') {
      setSubmittedNote(null);
      setSelectedClueId(null);
    }
    if (snapshot?.phase === 'FINAL_GUESSING') {
      setFinalLocked(false);
      setFinalAnswers(['', '', '']);
    }
  }, [snapshot?.phase, snapshot?.roundNumber, snapshot?.passNumber]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = codeInput.trim().toUpperCase();
    const cleanedName = nameInput.trim();
    if (!cleanedCode || !cleanedName) {
      setJoinError('Enter both a 4-letter Room Code and your Name.');
      return;
    }
    setConnecting(true);
    setJoinError(null);

    socketRef.current?.emit(
      'player:join',
      { code: cleanedCode, name: cleanedName },
      (res: {
        ok: boolean;
        playerId?: string;
        code?: string;
        snapshot?: PublicRoomSnapshot | null;
        error?: string;
      }) => {
        setConnecting(false);
        if (!res?.ok || !res.code || !res.playerId) {
          setJoinError(res?.error || 'Could not join that room.');
          return;
        }
        setJoinedCode(res.code);
        setPlayerId(res.playerId);
        if (res.snapshot) setSnapshot(res.snapshot);
      }
    );
  };

  const handleSubmitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessText.trim();
    if (!cleaned || !joinedCode || !playerId) return;

    socketRef.current?.emit(
      'player:submit_guess',
      {
        code: joinedCode,
        playerId,
        guess: cleaned,
        clueId: selectedClueId ?? undefined,
      },
      (res: { ok: boolean; error?: string }) => {
        if (res?.ok) {
          setSubmittedNote(`Locked in: “${cleaned}”`);
          setGuessText('');
        } else {
          setSubmittedNote(res?.error || 'Could not submit.');
        }
      }
    );
  };

  const handlePickFinalCategory = (questionId: string) => {
    if (!joinedCode || !playerId) return;
    socketRef.current?.emit('player:pick_final_category', {
      code: joinedCode,
      playerId,
      questionId,
    });
  };

  const handleSubmitFinals = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinedCode || !playerId) return;
    socketRef.current?.emit(
      'player:submit_final_answers',
      {
        code: joinedCode,
        playerId,
        answers: [finalAnswers[0].trim(), finalAnswers[1].trim(), finalAnswers[2].trim()],
      },
      (res: { ok: boolean }) => {
        if (res?.ok) setFinalLocked(true);
      }
    );
  };

  const me = snapshot?.contestants.find((c) => c.id === playerId);
  const isBoardRound =
    snapshot?.questionKind === 'BOARD' || snapshot?.questionKind === 'HEAD_TO_HEAD';
  const isFinalist = Boolean(playerId && snapshot?.finalistId === playerId);

  return (
    <div
      className={`pointless-root min-h-dvh flex flex-col ${
        darkMode ? 'pl-stage-dark' : 'pl-stage-light'
      }`}
    >
      <header className="border-b border-[#F6C915]/25 bg-[#0A0D29]/92 text-white px-4 py-3 flex items-center justify-between gap-4">
        <span className="font-pl-display text-xl font-bold uppercase tracking-wider whitespace-nowrap">
          POINTLESS <span className="text-[#F6C915]">LIVE</span>
        </span>
        <button
          type="button"
          onClick={onExitToHost}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A2464] hover:bg-[#26348A] border border-blue-400/35 text-xs font-bold cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Host Studio</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-8 flex flex-col justify-center">
        {!joinedCode ? (
          <div className="pl-gold-bezel rounded-2xl p-[3px]">
            <form
              onSubmit={handleJoin}
              className="bg-gradient-to-b from-[#172059] via-[#10143B] to-[#0B0D27] text-white rounded-[14px] p-6 space-y-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Live Contestant Podium</span>
                </div>
                <h1 className="font-pl-display text-3xl font-bold uppercase">Join Live Room</h1>
                <p className="text-xs text-blue-200/80">
                  Enter the 4-letter Room Code shown on the host screen to play along in real time.
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="room-code" className="text-xs font-bold uppercase text-blue-200">
                    Room Code
                  </label>
                  <input
                    id="room-code"
                    type="text"
                    maxLength={6}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="ABCD"
                    className="w-full rounded-xl bg-[#090D26] border border-blue-400/35 focus:border-[#F6C915] focus:outline-none px-4 py-3 font-pl-mono text-2xl font-extrabold tracking-[0.25em] uppercase text-center text-[#FFE47A]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="player-name" className="text-xs font-bold uppercase text-blue-200">
                    Your Contestant / Team Name
                  </label>
                  <input
                    id="player-name"
                    type="text"
                    maxLength={28}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Jordan & Sam"
                    className="w-full rounded-xl bg-[#090D26] border border-blue-400/35 focus:border-[#F6C915] focus:outline-none px-4 py-3 text-sm font-semibold text-white"
                  />
                </div>
              </div>

              {joinError && <p className="text-xs font-semibold text-red-300">{joinError}</p>}

              <button
                type="submit"
                disabled={connecting}
                className="w-full py-3.5 px-5 rounded-xl bg-[#F6C915] hover:bg-[#FFE066] text-[#1A0D00] font-pl-display text-lg font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {connecting ? 'Connecting...' : 'Enter Studio Podium'}
              </button>
            </form>
          </div>
        ) : (
          <div className="pl-gold-bezel rounded-2xl p-[3px]">
            <div className="bg-gradient-to-b from-[#161E54] via-[#0F1338] to-[#0A0C24] text-white rounded-[14px] p-5 space-y-5">
              {/* Player Status Bar */}
              <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Room {joinedCode} · {nameInput}
                  </p>
                  <p className="font-pl-display text-lg font-bold">
                    {snapshot ? snapshot.roundLabel : 'Waiting for Host to Start'}
                  </p>
                </div>
                {snapshot && (
                  <div className="text-right">
                    <p className="font-pl-mono text-lg font-extrabold text-[#FFE47A] tabular-nums">
                      £{snapshot.jackpot.toLocaleString()}
                    </p>
                    {me && (
                      <p className="font-pl-mono text-xs text-cyan-300 tabular-nums">
                        Your Score: {me.roundScore}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {!snapshot || snapshot.phase === 'SETUP' ? (
                <div className="py-10 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <h2 className="font-pl-display text-2xl font-bold uppercase">You’re on the Podium!</h2>
                  <p className="text-xs text-blue-200/80">
                    Keep this screen open — the first question will appear here as soon as the host starts the show.
                  </p>
                </div>
              ) : me?.eliminated ? (
                <div className="py-8 text-center space-y-2">
                  <p className="font-pl-display text-2xl font-bold uppercase text-red-300">
                    Eliminated — Watch the Main Screen!
                  </p>
                  <p className="text-xs text-blue-200/80">
                    Cheer on the remaining finalists as they battle for the £{snapshot.jackpot.toLocaleString()} Jackpot.
                  </p>
                </div>
              ) : snapshot.phase === 'FINAL_CATEGORY_PICK' && isFinalist ? (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#FFE47A]">
                    You’re in the Final! Choose Your Category:
                  </p>
                  {snapshot.finalCategoryChoices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handlePickFinalCategory(ch.id)}
                      className="w-full text-left rounded-xl bg-[#0D133B] hover:bg-[#1D2870] border border-blue-400/35 hover:border-[#F6C915] p-3.5 cursor-pointer"
                    >
                      <p className="text-[11px] font-bold text-cyan-300 uppercase">{ch.category}</p>
                      <p className="font-pl-display text-lg font-bold text-white">{ch.title}</p>
                    </button>
                  ))}
                </div>
              ) : snapshot.phase === 'FINAL_GUESSING' && isFinalist ? (
                <form onSubmit={handleSubmitFinals} className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#FFE47A] uppercase">The Jackpot Final</span>
                    <span className="font-pl-mono font-bold text-cyan-300 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {snapshot.timeLeft}s
                    </span>
                  </div>
                  <p className="font-pl-display text-xl font-bold">{snapshot.prompt}</p>
                  {finalLocked ? (
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-4 text-center text-sm font-bold text-emerald-200">
                      All 3 Final Answers Locked In! Watch the Pointless Tower!
                    </div>
                  ) : (
                    <>
                      {[0, 1, 2].map((idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={finalAnswers[idx]}
                          onChange={(e) => {
                            const next: [string, string, string] = [...finalAnswers] as [
                              string,
                              string,
                              string,
                            ];
                            next[idx] = e.target.value;
                            setFinalAnswers(next);
                          }}
                          placeholder={`Final Answer #${idx + 1}`}
                          className="w-full rounded-xl bg-[#090D26] border border-blue-400/30 px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#F6C915]"
                        />
                      ))}
                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-[#F6C915] text-[#1A0D00] font-pl-display text-lg font-bold uppercase cursor-pointer"
                      >
                        Lock In 3 Final Answers
                      </button>
                    </>
                  )}
                </form>
              ) : snapshot.phase === 'GUESSING' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-blue-200/80">
                    <span>{snapshot.category}</span>
                    <span className="font-pl-mono font-bold text-[#FFE47A] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {snapshot.timeLeft}s
                    </span>
                  </div>
                  <h2 className="font-pl-display text-2xl font-bold leading-tight">
                    {snapshot.prompt}
                  </h2>

                  {isBoardRound && (
                    <div className="grid grid-cols-2 gap-2">
                      {snapshot.boardClues.map((c) => {
                        const selected = selectedClueId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            disabled={c.revealed}
                            onClick={() => setSelectedClueId(c.id)}
                            className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer disabled:opacity-45 ${
                              selected
                                ? 'bg-[#213080] border-[#F6C915]'
                                : 'bg-[#0B102E] border-blue-400/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-pl-display text-sm font-bold truncate">
                                {c.clue}
                              </span>
                              {selected && <Check className="w-3.5 h-3.5 text-[#FFE47A] shrink-0" />}
                            </div>
                            {c.clueHint && (
                              <span className="text-[10px] text-blue-200/70 block truncate">
                                {c.clueHint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {me?.hasSubmitted || submittedNote ? (
                    <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/40 p-4 text-center text-sm font-bold text-cyan-200">
                      {submittedNote || 'Answer Locked In! Watch the Tower on the main screen.'}
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitGuess} className="space-y-2.5">
                      <input
                        type="text"
                        value={guessText}
                        onChange={(e) => setGuessText(e.target.value)}
                        placeholder="Type your lowest-scoring answer..."
                        className="w-full rounded-xl bg-[#090D26] border border-blue-400/35 focus:border-[#F6C915] focus:outline-none px-4 py-3 text-sm font-semibold text-white"
                      />
                      <button
                        type="submit"
                        disabled={!guessText.trim()}
                        className="w-full py-3 rounded-xl bg-[#F6C915] hover:bg-[#FFE066] disabled:opacity-45 text-[#1A0D00] font-pl-display text-lg font-bold uppercase flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>Lock In Answer</span>
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center space-y-2">
                  <Trophy className="w-10 h-10 text-[#F6C915] mx-auto" />
                  <h2 className="font-pl-display text-2xl font-bold uppercase">
                    {snapshot.phase === 'REVEALING' || snapshot.phase === 'FINAL_REVEALING'
                      ? 'Eyes on the Pointless Column!'
                      : snapshot.phase === 'GAME_OVER'
                        ? snapshot.jackpotWon
                          ? 'JACKPOT WON!'
                          : 'Show Complete!'
                        : 'Get Ready for the Next Pass'}
                  </h2>
                  {snapshot.activeTower && (
                    <p className="text-sm text-cyan-200 font-semibold">
                      {snapshot.activeTower.contestantName}: “{snapshot.activeTower.guess}” →{' '}
                      <span className="font-pl-mono text-[#FFE47A]">
                        {snapshot.activeTower.currentDisplayScore}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
