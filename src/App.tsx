import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { io, type Socket } from 'socket.io-client';
import {
  ArrowRight,
  Clock,
  FastForward,
  Moon,
  Radio,
  Repeat,
  Sliders,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  pickFinalCategoryChoices,
  pickRandomQuestion,
} from './data/questions';
import type {
  BoardTileState,
  Contestant,
  FeedSubmission,
  FinalGuessSlot,
  GameConfig,
  GamePhase,
  HallOfFameEntry,
  PointlessAnswer,
  PointlessQuestion,
  PublicRoomSnapshot,
  RemotePlayerInfo,
  TowerRevealState,
} from './types/game';
import {
  createHostModeContestants,
  createSimulatedContestants,
  generateBotGuess,
  loadHallOfFame,
  pickAvatarColor,
  recordHallOfFameResult,
} from './utils/botEngine';
import { matchPointlessAnswer } from './utils/fuzzyMatch';
import { soundEngine } from './utils/soundEngine';
import { SetupScreen } from './components/SetupScreen';
import { PointlessTower } from './components/PointlessTower';
import { QuestionBoard } from './components/QuestionBoard';
import { ContestantPodiums } from './components/ContestantPodiums';
import { SidePanel } from './components/SidePanel';
import { HostDrawer } from './components/HostDrawer';
import {
  EliminationModal,
  FinalCategoryModal,
  GameOverModal,
  RedXOverlay,
} from './components/BroadcastModals';
import { PlayerJoinView } from './components/PlayerJoinView';

const DEFAULT_CONFIG: GameConfig = {
  mode: 'simulated',
  format: 'full',
  humanName: 'Alex & Sam',
  guessTimer: 30,
  finalTimer: 60,
  startingJackpot: 1000,
  selectedCategories: [],
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function firePointlessConfetti(isJackpot = false) {
  try {
    confetti({
      particleCount: isJackpot ? 130 : 70,
      spread: isJackpot ? 95 : 65,
      origin: { y: 0.6 },
      colors: ['#F6C915', '#FFE47A', '#38BDF8', '#FFFFFF'],
    });
    if (isJackpot) {
      setTimeout(() => {
        confetti({
          particleCount: 90,
          angle: 60,
          spread: 70,
          origin: { x: 0.1, y: 0.65 },
          colors: ['#F6C915', '#FFE47A', '#60A5FA'],
        });
        confetti({
          particleCount: 90,
          angle: 120,
          spread: 70,
          origin: { x: 0.9, y: 0.65 },
          colors: ['#F6C915', '#FFE47A', '#60A5FA'],
        });
      }, 280);
    }
  } catch {
    // Ignore canvas errors in headless browsers
  }
}

function makeBoardTiles(question: PointlessQuestion): BoardTileState[] {
  return question.answers.map((answer) => ({
    answer,
    revealed: false,
  }));
}

export default function App() {
  // Check URL for ?join=CODE so mobile/tab players land directly in PlayerJoinView
  const initialJoinParam = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('join') || '').trim().toUpperCase();
  }, []);

  const [viewMode, setViewMode] = useState<'host' | 'join'>(
    initialJoinParam ? 'join' : 'host'
  );
  const [darkMode, setDarkMode] = useState(true);
  const [muted, setMuted] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [hostDrawerOpen, setHostDrawerOpen] = useState(false);

  // Configuration & Hall of Fame
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [hofEntries, setHofEntries] = useState<HallOfFameEntry[]>(() => loadHallOfFame());

  // Live Multiplayer Room (Socket.IO)
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerInfo[]>([]);
  const hostSocketRef = useRef<Socket | null>(null);

  // Core Show State
  const [phase, setPhase] = useState<GamePhase>('SETUP');
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [passNumber, setPassNumber] = useState<number>(1);
  const [jackpot, setJackpot] = useState<number>(DEFAULT_CONFIG.startingJackpot);
  const [timeLeft, setTimeLeft] = useState<number>(DEFAULT_CONFIG.guessTimer);
  const [maxTimer, setMaxTimer] = useState<number>(DEFAULT_CONFIG.guessTimer);

  const [currentQuestion, setCurrentQuestion] = useState<PointlessQuestion | null>(null);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [boardTiles, setBoardTiles] = useState<BoardTileState[]>([]);
  const [selectedClueId, setSelectedClueId] = useState<string | null>(null);

  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [submissions, setSubmissions] = useState<FeedSubmission[]>([]);
  const [claimedOpenAnswers, setClaimedOpenAnswers] = useState<
    Array<{ answer: PointlessAnswer; contestantName: string; avatarColor: string }>
  >([]);
  const [claimedAnswerIds, setClaimedAnswerIds] = useState<string[]>([]);

  // Active Tower Reveal & Dramatic Overlays
  const [towerReveal, setTowerReveal] = useState<TowerRevealState | null>(null);
  const [redXVisible, setRedXVisible] = useState(false);
  const [redXLabel, setRedXLabel] = useState('INCORRECT · 100 POINTS');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Elimination & Head-to-Head
  const [lastEliminated, setLastEliminated] = useState<Contestant[]>([]);
  const [h2hWinnerNote, setH2hWinnerNote] = useState<string | null>(null);

  // Jackpot Final State
  const [finalistId, setFinalistId] = useState<string | null>(null);
  const [finalCategoryChoices, setFinalCategoryChoices] = useState<PointlessQuestion[]>([]);
  const [finalSlots, setFinalSlots] = useState<FinalGuessSlot[]>([
    { index: 0, guess: '', revealed: false, matchedAnswerText: null, score: null, isCorrect: false, isPointless: false, isDuplicate: false },
    { index: 1, guess: '', revealed: false, matchedAnswerText: null, score: null, isCorrect: false, isPointless: false, isDuplicate: false },
    { index: 2, guess: '', revealed: false, matchedAnswerText: null, score: null, isCorrect: false, isPointless: false, isDuplicate: false },
  ]);
  const [activeFinalRevealIdx, setActiveFinalRevealIdx] = useState<number | null>(null);
  const [jackpotWon, setJackpotWon] = useState(false);

  // Refs for cancellation-safe async reveal loops and live socket callbacks
  const revealRunIdRef = useRef(0);
  const phaseRef = useRef(phase);
  const contestantsRef = useRef(contestants);
  const currentQuestionRef = useRef(currentQuestion);
  const claimedIdsRef = useRef(claimedAnswerIds);
  const jackpotRef = useRef(jackpot);
  const finalCategoryChoicesRef = useRef(finalCategoryChoices);
  const finalistIdRef = useRef(finalistId);

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { contestantsRef.current = contestants; }, [contestants]);
  useEffect(() => { currentQuestionRef.current = currentQuestion; }, [currentQuestion]);
  useEffect(() => { claimedIdsRef.current = claimedAnswerIds; }, [claimedAnswerIds]);
  useEffect(() => { jackpotRef.current = jackpot; }, [jackpot]);
  useEffect(() => { finalCategoryChoicesRef.current = finalCategoryChoices; }, [finalCategoryChoices]);
  useEffect(() => { finalistIdRef.current = finalistId; }, [finalistId]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.body.style.backgroundColor = darkMode ? '#080A1E' : '#F4F7FC';
  }, [darkMode]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  const roundLabel = useMemo(() => {
    if (!currentQuestion) return 'Studio Lobby';
    if (currentQuestion.kind === 'FINAL') return 'The Jackpot Final';
    if (currentQuestion.kind === 'HEAD_TO_HEAD') return 'Round 3 · Head-to-Head';
    if (currentQuestion.kind === 'BOARD') return `Round ${roundNumber} · Board Round`;
    return `Round ${roundNumber} · Open Category`;
  }, [currentQuestion, roundNumber]);

  const humanContestant = useMemo(
    () => contestants.find((c) => c.isHuman),
    [contestants]
  );

  const finalist = useMemo(
    () => contestants.find((c) => c.id === finalistId) ?? null,
    [contestants, finalistId]
  );

  // =========================================================================
  // Core Contestant Guess Registration (Human, Bot, Host, or Live Remote)
  // =========================================================================
  const registerContestantGuess = useCallback(
    (contestantId: string, rawGuess: string, clueId?: string) => {
      if (phaseRef.current !== 'GUESSING') return;
      const trimmed = rawGuess.trim();
      if (!trimmed) return;

      const q = currentQuestionRef.current;
      const matchedClue = clueId
        ? q?.answers.find((a) => a.id === clueId)?.clue
        : undefined;

      setContestants((prev) =>
        prev.map((c) =>
          c.id === contestantId && !c.eliminated
            ? {
                ...c,
                pendingGuess: trimmed,
                pendingClueId: clueId,
                hasSubmitted: true,
              }
            : c
        )
      );

      const target = contestantsRef.current.find((c) => c.id === contestantId);
      if (target && !target.eliminated) {
        setSubmissions((prev) => [
          ...prev,
          {
            id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            contestantId: target.id,
            contestantName: target.name,
            avatarColor: target.avatarColor,
            guess: trimmed,
            clueText: matchedClue,
            status: 'pending',
            timestamp: Date.now(),
          },
        ]);
      }
    },
    []
  );

  // =========================================================================
  // Final Round Helpers (declared early so Socket.IO listeners can invoke them)
  // =========================================================================
  const startFinalRevealSequence = useCallback(async (answers: [string, string, string]) => {
    const q = currentQuestionRef.current;
    const champ = contestantsRef.current.find((c) => c.id === finalistIdRef.current);
    if (!q || !champ) return;

    const myRunId = ++revealRunIdRef.current;
    setPhase('FINAL_REVEALING');
    setStatusBanner('Silence in the studio — sending your 3 answers down the Pointless Column...');

    const initialSlots: FinalGuessSlot[] = [0, 1, 2].map((i) => ({
      index: i as 0 | 1 | 2,
      guess: answers[i] || '',
      revealed: false,
      matchedAnswerText: null,
      score: null,
      isCorrect: false,
      isPointless: false,
      isDuplicate: false,
    }));
    setFinalSlots(initialSlots);

    const usedInFinal = new Set<string>();
    let wonJackpot = false;
    let pointlessFoundInFinal = 0;

    for (let idx = 0; idx < 3; idx++) {
      if (revealRunIdRef.current !== myRunId) return;
      const guessText = answers[idx] || '';
      setActiveFinalRevealIdx(idx);

      const match = matchPointlessAnswer(guessText, q.answers);
      const isDuplicate = Boolean(match.matched && match.answer && usedInFinal.has(match.answer.id));
      const isCorrect = Boolean(match.matched && match.answer && !isDuplicate);
      const targetScore = isCorrect && match.answer ? match.answer.score : 100;
      const isPointless = isCorrect && targetScore === 0;

      if (isCorrect && match.answer) {
        usedInFinal.add(match.answer.id);
      }

      setTowerReveal({
        contestantId: champ.id,
        contestantName: `${champ.name} · Answer ${idx + 1}`,
        avatarColor: champ.avatarColor,
        guess: guessText || 'No Answer',
        matchedAnswerText: isCorrect && match.answer ? match.answer.text : null,
        targetScore,
        isCorrect,
        isPointless,
        isDuplicate,
        currentDisplayScore: 100,
        status: isCorrect ? 'counting' : 'wrong',
        fact: isCorrect ? match.answer?.fact : undefined,
      });

      await sleep(550);
      if (revealRunIdRef.current !== myRunId) return;

      if (!isCorrect) {
        soundEngine.playWrongAnswer();
        setRedXLabel(isDuplicate ? 'DUPLICATE ANSWER · 100' : 'INCORRECT · 100 POINTS');
        setRedXVisible(true);
        await sleep(1050);
        setRedXVisible(false);
      } else {
        let cur = 100;
        while (cur > targetScore) {
          if (revealRunIdRef.current !== myRunId) return;
          const step = cur > 40 ? 4 : cur > 16 ? 2 : 1;
          cur = Math.max(targetScore, cur - step);
          setTowerReveal((prev) => (prev ? { ...prev, currentDisplayScore: cur } : null));
          soundEngine.playTowerTick(cur);
          await sleep(cur <= 12 ? 95 : cur <= 30 ? 52 : 32);
        }

        if (isPointless) {
          pointlessFoundInFinal += 1;
          wonJackpot = true;
          setTowerReveal((prev) => (prev ? { ...prev, status: 'pointless' } : null));
          soundEngine.playJackpotWin();
          firePointlessConfetti(true);
          setStatusBanner(`POINTLESS!! ${champ.name} wins the £${jackpotRef.current.toLocaleString()} Jackpot!`);
        } else {
          setTowerReveal((prev) => (prev ? { ...prev, status: 'stopped' } : null));
          soundEngine.playScoreStop(targetScore);
        }
      }

      setFinalSlots((prev) =>
        prev.map((slot) =>
          slot.index === idx
            ? {
                ...slot,
                revealed: true,
                matchedAnswerText: isCorrect && match.answer ? match.answer.text : null,
                score: targetScore,
                isCorrect,
                isPointless,
                isDuplicate,
              }
            : slot
        )
      );

      await sleep(isPointless ? 2200 : 1200);
      if (wonJackpot) break;
    }

    if (revealRunIdRef.current !== myRunId) return;

    setActiveFinalRevealIdx(null);
    setJackpotWon(wonJackpot);
    setPhase('GAME_OVER');

    const updatedHof = recordHallOfFameResult({
      name: champ.name,
      wonTrophy: true,
      pointlessCount: champ.pointlessCount + pointlessFoundInFinal,
      jackpotWonAmount: wonJackpot ? jackpotRef.current : 0,
    });
    setHofEntries(updatedHof);
  }, []);

  const handlePickFinalCategory = useCallback(
    (questionId: string) => {
      const chosen = finalCategoryChoicesRef.current.find((q) => q.id === questionId);
      if (!chosen) return;
      soundEngine.playTileFlip();
      setCurrentQuestion(chosen);
      setUsedQuestionIds((prev) => [...prev, chosen.id]);
      setBoardTiles([]);
      setTowerReveal(null);
      setFinalSlots([
        { index: 0, guess: '', revealed: false, matchedAnswerText: null, score: null, isCorrect: false, isPointless: false, isDuplicate: false },
        { index: 1, guess: '', revealed: false, matchedAnswerText: null, score: null, isCorrect: false, isPointless: false, isDuplicate: false },
        { index: 2, guess: '', revealed: false, matchedAnswerText: null, score: null, isCorrect: false, isPointless: false, isDuplicate: false },
      ]);
      setTimeLeft(config.finalTimer);
      setMaxTimer(config.finalTimer);
      setPhase('FINAL_GUESSING');
      setStatusBanner(`Final Category Locked: ${chosen.title}. Lock in 3 answers to hunt for ZERO!`);
    },
    [config.finalTimer]
  );

  // =========================================================================
  // Socket.IO Live Room Connection (Host Side)
  // =========================================================================
  const createLiveRoom = useCallback(() => {
    if (hostSocketRef.current?.connected && roomCode) return;

    const socket = io({ path: '/socket.io/', transports: ['websocket', 'polling'] });
    hostSocketRef.current = socket;

    socket.on('connect', () => {
      socket.emit(
        'room:create',
        { existingCode: roomCode ?? undefined },
        (res: { ok: boolean; code?: string; players?: RemotePlayerInfo[] }) => {
          if (res?.ok && res.code) {
            setRoomCode(res.code);
            setRemotePlayers(res.players ?? []);
          }
        }
      );
    });

    socket.on('room:players_updated', (payload: { players: RemotePlayerInfo[] }) => {
      setRemotePlayers(payload.players ?? []);
    });

    socket.on(
      'room:player_guess',
      (payload: { playerId: string; guess: string; clueId?: string }) => {
        registerContestantGuess(payload.playerId, payload.guess, payload.clueId);
      }
    );

    socket.on(
      'room:final_category_picked',
      (payload: { playerId: string; questionId: string }) => {
        if (
          phaseRef.current === 'FINAL_CATEGORY_PICK' &&
          payload.playerId === finalistIdRef.current
        ) {
          handlePickFinalCategory(payload.questionId);
        }
      }
    );

    socket.on(
      'room:final_answers_submitted',
      (payload: { playerId: string; answers: [string, string, string] }) => {
        if (
          phaseRef.current === 'FINAL_GUESSING' &&
          payload.playerId === finalistIdRef.current
        ) {
          startFinalRevealSequence(payload.answers);
        }
      }
    );
  }, [roomCode, registerContestantGuess, handlePickFinalCategory, startFinalRevealSequence]);

  useEffect(() => {
    return () => {
      hostSocketRef.current?.disconnect();
    };
  }, []);

  // Broadcast public room snapshot to connected remote players whenever live room state updates
  useEffect(() => {
    if (!roomCode || !hostSocketRef.current?.connected) return;
    const snapshot: PublicRoomSnapshot = {
      roomCode,
      phase,
      roundNumber,
      roundLabel,
      passNumber,
      timeLeft,
      maxTimer,
      jackpot,
      questionKind: currentQuestion?.kind ?? null,
      category: currentQuestion?.category ?? '',
      title: currentQuestion?.title ?? '',
      prompt: currentQuestion?.prompt ?? '',
      surveyLine: currentQuestion?.surveyLine ?? '',
      boardClues: boardTiles.map((t) => ({
        id: t.answer.id,
        clue: t.answer.clue || t.answer.text,
        clueHint: t.answer.clueHint,
        revealed: t.revealed,
        revealedAnswer: t.revealed ? t.answer.text : undefined,
        revealedScore: t.revealed ? t.answer.score : undefined,
        claimedByName: t.claimedByName,
      })),
      contestants: contestants.map((c) => ({
        id: c.id,
        name: c.name,
        avatarColor: c.avatarColor,
        eliminated: c.eliminated,
        roundScore: c.roundScore,
        h2hWins: c.h2hWins,
        hasSubmitted: c.hasSubmitted,
        pointlessCount: c.pointlessCount,
      })),
      finalistId,
      finalistName: finalist?.name ?? null,
      finalCategoryChoices: finalCategoryChoices.map((q) => ({
        id: q.id,
        category: q.category,
        title: q.title,
      })),
      finalSlots,
      activeTower: towerReveal,
      jackpotWon,
    };

    hostSocketRef.current.emit('host:sync_state', { code: roomCode, snapshot });
  }, [
    roomCode,
    phase,
    roundNumber,
    roundLabel,
    passNumber,
    timeLeft,
    maxTimer,
    jackpot,
    currentQuestion,
    boardTiles,
    contestants,
    finalistId,
    finalist?.name,
    finalCategoryChoices,
    finalSlots,
    towerReveal,
    jackpotWon,
  ]);

  // =========================================================================
  // Start Show & Round Loaders
  // =========================================================================
  const loadRound = useCallback(
    (
      kind: 'OPEN' | 'BOARD' | 'HEAD_TO_HEAD',
      nextRoundNum: number,
      nextPassNum: number,
      excludeIds: string[],
      resetRoundScores: boolean,
      customOverride?: PointlessQuestion
    ) => {
      const q =
        customOverride ??
        pickRandomQuestion(kind, config.selectedCategories, excludeIds);

      setRoundNumber(nextRoundNum);
      setPassNumber(nextPassNum);
      setCurrentQuestion(q);
      setUsedQuestionIds((prev) => (prev.includes(q.id) ? prev : [...prev, q.id]));
      setBoardTiles(kind === 'BOARD' || kind === 'HEAD_TO_HEAD' ? makeBoardTiles(q) : []);
      setSelectedClueId(null);
      setClaimedOpenAnswers([]);
      setClaimedAnswerIds([]);
      setTowerReveal(null);
      setH2hWinnerNote(null);
      setSubmissions([]);
      setTimeLeft(config.guessTimer);
      setMaxTimer(config.guessTimer);

      setContestants((prev) =>
        prev.map((c) => ({
          ...c,
          roundScore: resetRoundScores ? 0 : c.roundScore,
          pendingGuess: undefined,
          pendingClueId: undefined,
          hasSubmitted: false,
        }))
      );

      setPhase('GUESSING');
      setStatusBanner(
        kind === 'HEAD_TO_HEAD'
          ? `Head-to-Head Question ${nextPassNum} — Lowest score wins the point!`
          : `Round ${nextRoundNum} · Pass ${nextPassNum} is live!`
      );
    },
    [config.selectedCategories, config.guessTimer]
  );

  const startShow = useCallback(() => {
    soundEngine.unlock();
    revealRunIdRef.current += 1;

    let initialPlayers: Contestant[];
    if (config.mode === 'host') {
      initialPlayers = createHostModeContestants(config.humanName);
    } else if (config.mode === 'live') {
      const joined: Contestant[] = remotePlayers.map((rp) => ({
        id: rp.id,
        name: rp.name,
        avatarColor: rp.avatarColor,
        isHuman: false,
        isBot: false,
        isRemote: true,
        eliminated: false,
        roundScore: 0,
        totalScore: 0,
        pointlessCount: 0,
        h2hWins: 0,
        hasSubmitted: false,
        passHistory: [],
      }));

      // Include host if no remote players joined yet, and top up to 4 podiums with bots
      if (joined.length === 0) {
        initialPlayers = createSimulatedContestants(config.humanName);
      } else {
        const botsNeeded = Math.max(0, 4 - joined.length);
        const fillerNames = ['Clara & Dev', 'Oliver & Mae', 'Priya & Gareth'];
        const bots: Contestant[] = Array.from({ length: botsNeeded }, (_, idx) => ({
          id: `live-bot-${idx + 1}`,
          name: fillerNames[idx % fillerNames.length],
          avatarColor: pickAvatarColor(joined.length + idx),
          isHuman: false,
          isBot: true,
          isRemote: false,
          eliminated: false,
          roundScore: 0,
          totalScore: 0,
          pointlessCount: 0,
          h2hWins: 0,
          hasSubmitted: false,
          passHistory: [],
        }));
        initialPlayers = [...joined, ...bots];
      }
    } else {
      initialPlayers = createSimulatedContestants(config.humanName);
    }

    setContestants(initialPlayers);
    setJackpot(config.startingJackpot);
    setJackpotWon(false);
    setFinalistId(null);
    setLastEliminated([]);
    setUsedQuestionIds([]);

    const firstQuestion = pickRandomQuestion('OPEN', config.selectedCategories, []);
    setRoundNumber(1);
    setPassNumber(1);
    setCurrentQuestion(firstQuestion);
    setUsedQuestionIds([firstQuestion.id]);
    setBoardTiles([]);
    setSelectedClueId(null);
    setClaimedOpenAnswers([]);
    setClaimedAnswerIds([]);
    setTowerReveal(null);
    setSubmissions([]);
    setTimeLeft(config.guessTimer);
    setMaxTimer(config.guessTimer);
    setPhase('GUESSING');
    setStatusBanner('Round 1 · Pass 1 — Aim for the lowest correct answer!');
  }, [config, remotePlayers]);

  // =========================================================================
  // Pass Reveal Sequence (100-to-0 Pointless Tower Countdown!)
  // =========================================================================
  const runPassRevealSequence = useCallback(async () => {
    if (phaseRef.current !== 'GUESSING') return;
    const q = currentQuestionRef.current;
    if (!q) return;

    const myRunId = ++revealRunIdRef.current;
    setPhase('REVEALING');
    setStatusBanner('Submissions locked! Sending answers down the Pointless Column...');

    const active = contestantsRef.current.filter((c) => !c.eliminated);
    const localClaimed = new Set(claimedIdsRef.current);
    const passScores = new Map<string, number>();

    for (const c of active) {
      if (revealRunIdRef.current !== myRunId) return;
      const guessText = c.pendingGuess?.trim() || '';
      const clueId = c.pendingClueId;
      const clueObj = clueId ? q.answers.find((a) => a.id === clueId) : undefined;

      // Match guess against valid answers (or specific clue if selected)
      const match = matchPointlessAnswer(
        guessText,
        q.answers,
        q.kind === 'BOARD' || q.kind === 'HEAD_TO_HEAD' ? clueId : undefined
      );

      // In Board/H2H, if human typed a valid board answer without clicking a clue first, still accept it!
      const fallbackMatch =
        !match.matched && (q.kind === 'BOARD' || q.kind === 'HEAD_TO_HEAD') && clueId
          ? matchPointlessAnswer(guessText, q.answers)
          : match;

      const finalMatch = match.matched ? match : fallbackMatch;
      const isDuplicate = Boolean(
        finalMatch.matched && finalMatch.answer && localClaimed.has(finalMatch.answer.id)
      );
      const isCorrect = Boolean(finalMatch.matched && finalMatch.answer && !isDuplicate);
      const targetScore = isCorrect && finalMatch.answer ? finalMatch.answer.score : 100;
      const isPointless = isCorrect && targetScore === 0;

      if (isCorrect && finalMatch.answer) {
        localClaimed.add(finalMatch.answer.id);
        setClaimedAnswerIds(Array.from(localClaimed));
      }

      setTowerReveal({
        contestantId: c.id,
        contestantName: c.name,
        avatarColor: c.avatarColor,
        guess: guessText || 'No Answer',
        clueText: clueObj?.clue ?? finalMatch.answer?.clue,
        matchedAnswerText: isCorrect && finalMatch.answer ? finalMatch.answer.text : null,
        targetScore,
        isCorrect,
        isPointless,
        isDuplicate,
        currentDisplayScore: 100,
        status: isCorrect ? 'counting' : 'wrong',
        fact: isCorrect ? finalMatch.answer?.fact : undefined,
      });

      await sleep(480);
      if (revealRunIdRef.current !== myRunId) return;

      if (!isCorrect) {
        soundEngine.playWrongAnswer();
        setRedXLabel(isDuplicate ? 'ALREADY TAKEN · 100 POINTS' : 'INCORRECT · 100 POINTS');
        setRedXVisible(true);
        await sleep(980);
        setRedXVisible(false);
      } else {
        // Smooth countdown animation on the Pointless Column!
        let cur = 100;
        while (cur > targetScore) {
          if (revealRunIdRef.current !== myRunId) return;
          const step = cur > 45 ? 5 : cur > 18 ? 3 : 1;
          cur = Math.max(targetScore, cur - step);
          setTowerReveal((prev) => (prev ? { ...prev, currentDisplayScore: cur } : null));
          soundEngine.playTowerTick(cur);
          await sleep(cur <= 10 ? 80 : cur <= 25 ? 46 : 28);
        }

        if (isPointless) {
          setTowerReveal((prev) => (prev ? { ...prev, status: 'pointless' } : null));
          soundEngine.playPointlessFanfare();
          firePointlessConfetti(false);
          setJackpot((j) => j + 250);
          setStatusBanner(`POINTLESS ANSWER by ${c.name}! +£250 added to the Jackpot!`);
        } else {
          setTowerReveal((prev) => (prev ? { ...prev, status: 'stopped' } : null));
          soundEngine.playScoreStop(targetScore);
        }

        if (finalMatch.answer) {
          if (q.kind === 'OPEN') {
            setClaimedOpenAnswers((prev) => [
              ...prev,
              {
                answer: finalMatch.answer!,
                contestantName: c.name,
                avatarColor: c.avatarColor,
              },
            ]);
          } else {
            soundEngine.playTileFlip();
            setBoardTiles((prev) =>
              prev.map((tile) =>
                tile.answer.id === finalMatch.answer!.id
                  ? {
                      ...tile,
                      revealed: true,
                      claimedByName: c.name,
                      claimedByColor: c.avatarColor,
                    }
                  : tile
              )
            );
          }
        }
      }

      passScores.set(c.id, targetScore);

      // Update contestant score & feed status
      setContestants((prev) =>
        prev.map((item) =>
          item.id === c.id
            ? {
                ...item,
                roundScore: item.roundScore + targetScore,
                totalScore: item.totalScore + targetScore,
                pointlessCount: item.pointlessCount + (isPointless ? 1 : 0),
                passHistory: [
                  ...item.passHistory,
                  {
                    round: roundNumber,
                    pass: passNumber,
                    guess: guessText || 'No Answer',
                    matchedText: finalMatch.answer?.text,
                    clueText: clueObj?.clue ?? finalMatch.answer?.clue,
                    score: targetScore,
                    isCorrect,
                    isPointless,
                    isDuplicate,
                  },
                ],
              }
            : item
        )
      );

      setSubmissions((prev) => {
        const idx = [...prev]
          .reverse()
          .findIndex((s) => s.contestantId === c.id && s.status === 'pending');
        if (idx === -1) {
          return [
            ...prev,
            {
              id: `rev-${Date.now()}-${c.id}`,
              contestantId: c.id,
              contestantName: c.name,
              avatarColor: c.avatarColor,
              guess: guessText || 'No Answer',
              status: isPointless
                ? 'pointless'
                : isDuplicate
                  ? 'duplicate'
                  : isCorrect
                    ? 'correct'
                    : 'wrong',
              matchedAnswerText: finalMatch.answer?.text,
              score: targetScore,
              timestamp: Date.now(),
            },
          ];
        }
        const realIdx = prev.length - 1 - idx;
        return prev.map((s, i) =>
          i === realIdx
            ? {
                ...s,
                status: isPointless
                  ? 'pointless'
                  : isDuplicate
                    ? 'duplicate'
                    : isCorrect
                      ? 'correct'
                      : 'wrong',
                matchedAnswerText: finalMatch.answer?.text,
                score: targetScore,
              }
            : s
        );
      });

      await sleep(isPointless ? 1700 : 850);
    }

    if (revealRunIdRef.current !== myRunId) return;

    // Decide what happens after this pass finishes!
    if (q.kind === 'HEAD_TO_HEAD') {
      // Reveal remaining tiles on the H2H board so everyone sees the Pointless answer
      setBoardTiles((prev) =>
        prev.map((t) => (t.revealed ? t : { ...t, revealed: true, missedReveal: true }))
      );

      const [p1, p2] = active;
      const s1 = passScores.get(p1.id) ?? 100;
      const s2 = passScores.get(p2.id) ?? 100;

      if (s1 === s2) {
        setH2hWinnerNote(`Dead heat at ${s1} points! No point awarded — next question!`);
        setPhase('H2H_RESULT');
      } else {
        const winner = s1 < s2 ? p1 : p2;
        const nextWins = winner.h2hWins + 1;
        setContestants((prev) =>
          prev.map((c) => (c.id === winner.id ? { ...c, h2hWins: nextWins } : c))
        );
        if (nextWins >= 2) {
          setFinalistId(winner.id);
          setH2hWinnerNote(
            `${winner.name} wins Head-to-Head (${nextWins}–${(s1 < s2 ? p2 : p1).h2hWins}) and claims the Pointless Trophy!`
          );
        } else {
          setH2hWinnerNote(`${winner.name} takes the point with ${Math.min(s1, s2)} vs ${Math.max(s1, s2)}!`);
        }
        setPhase('H2H_RESULT');
      }
      return;
    }

    // OPEN or BOARD Round
    if (passNumber === 1) {
      setPhase('PASS_SUMMARY');
      setStatusBanner(`Pass 1 complete! Ready for Pass 2 of Round ${roundNumber}.`);
      return;
    }

    // End of Pass 2 -> Reveal remaining board tiles & eliminate highest score!
    if (q.kind === 'BOARD') {
      setBoardTiles((prev) =>
        prev.map((t) => (t.revealed ? t : { ...t, revealed: true, missedReveal: true }))
      );
    }

    const updatedActive = contestantsRef.current.filter((c) => !c.eliminated);
    const sortedByWorst = [...updatedActive].sort((a, b) => {
      if (b.roundScore !== a.roundScore) return b.roundScore - a.roundScore;
      return b.totalScore - a.totalScore;
    });

    if (config.format === 'quick') {
      // Quick Show: Lowest score goes straight to Jackpot Final!
      const winner = sortedByWorst[sortedByWorst.length - 1];
      const knockedOut = sortedByWorst.filter((c) => c.id !== winner.id);
      setContestants((prev) =>
        prev.map((c) =>
          c.id !== winner.id ? { ...c, eliminated: true, eliminatedRound: roundNumber } : c
        )
      );
      setLastEliminated(knockedOut);
      setFinalistId(winner.id);
      setPhase('ELIMINATION');
    } else {
      // Full TV Show: Eliminate the 1 highest-scoring pair!
      const worst = sortedByWorst[0];
      setContestants((prev) =>
        prev.map((c) =>
          c.id === worst.id ? { ...c, eliminated: true, eliminatedRound: roundNumber } : c
        )
      );
      setLastEliminated([worst]);
      setPhase('ELIMINATION');
    }
  }, [config.format, passNumber, roundNumber]);

  // =========================================================================
  // Timers & Bot Automation
  // =========================================================================
  // Countdown clock during GUESSING and FINAL_GUESSING
  useEffect(() => {
    if (phase !== 'GUESSING' && phase !== 'FINAL_GUESSING') return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 6) {
          soundEngine.playCountdownTick(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase]);

  // When clock reaches 0, automatically trigger reveal
  useEffect(() => {
    if (timeLeft > 0) return;
    if (phase === 'GUESSING') {
      runPassRevealSequence();
    } else if (phase === 'FINAL_GUESSING') {
      // Auto-reveal whatever slots exist (or bot-generated if bot finalist)
      startFinalRevealSequence([
        finalSlots[0].guess,
        finalSlots[1].guess,
        finalSlots[2].guess,
      ]);
    }
  }, [timeLeft, phase, runPassRevealSequence, startFinalRevealSequence, finalSlots]);

  // Auto-trigger reveal as soon as ALL active contestants have locked in their answer!
  useEffect(() => {
    if (phase !== 'GUESSING') return;
    const active = contestants.filter((c) => !c.eliminated);
    if (active.length > 0 && active.every((c) => c.hasSubmitted)) {
      const t = window.setTimeout(() => {
        runPassRevealSequence();
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [phase, contestants, runPassRevealSequence]);

  // Staggered realistic Bot guesses during GUESSING
  useEffect(() => {
    if (phase !== 'GUESSING' || !currentQuestion) return;
    const botsPending = contestants.filter((c) => !c.eliminated && c.isBot && !c.hasSubmitted);
    if (botsPending.length === 0) return;

    const scheduledIds: number[] = [];
    const reservedForBots = new Set(claimedAnswerIds);

    botsPending.forEach((bot, idx) => {
      const delayMs = 1500 + idx * 1400 + Math.floor(Math.random() * 1100);
      const t = window.setTimeout(() => {
        if (phaseRef.current !== 'GUESSING') return;
        const q = currentQuestionRef.current;
        if (!q) return;
        const boost = q.kind === 'HEAD_TO_HEAD' ? 1 : roundNumber === 2 ? 0.5 : 0;
        const pick = generateBotGuess(q, reservedForBots, boost);
        if (pick.clueId) reservedForBots.add(pick.clueId);
        const match = matchPointlessAnswer(pick.guess, q.answers, pick.clueId);
        if (match.matched && match.answer) reservedForBots.add(match.answer.id);
        registerContestantGuess(bot.id, pick.guess, pick.clueId);
      }, delayMs);
      scheduledIds.push(t);
    });

    return () => {
      scheduledIds.forEach((id) => window.clearTimeout(id));
    };
  }, [phase, currentQuestion, roundNumber, passNumber, registerContestantGuess]); // eslint-disable-line react-hooks/exhaustive-deps

  // If a Bot reaches the Final (e.g. human was eliminated), auto-play Bot's category choice & 3 final answers!
  useEffect(() => {
    if (phase === 'FINAL_CATEGORY_PICK' && finalist?.isBot && finalCategoryChoices.length > 0) {
      const t = window.setTimeout(() => {
        const pick =
          finalCategoryChoices[Math.floor(Math.random() * finalCategoryChoices.length)];
        handlePickFinalCategory(pick.id);
      }, 1800);
      return () => window.clearTimeout(t);
    }

    if (phase === 'FINAL_GUESSING' && finalist?.isBot && currentQuestion) {
      const t = window.setTimeout(() => {
        const used = new Set<string>();
        const picks: string[] = [];
        for (let i = 0; i < 3; i++) {
          const g = generateBotGuess(currentQuestion, used, 1.2);
          picks.push(g.guess);
          const m = matchPointlessAnswer(g.guess, currentQuestion.answers);
          if (m.matched && m.answer) used.add(m.answer.id);
        }
        startFinalRevealSequence([picks[0] || '', picks[1] || '', picks[2] || '']);
      }, 2400);
      return () => window.clearTimeout(t);
    }
  }, [
    phase,
    finalist,
    finalCategoryChoices,
    currentQuestion,
    handlePickFinalCategory,
    startFinalRevealSequence,
  ]);

  // =========================================================================
  // Phase Progression Handlers
  // =========================================================================
  const handleStartPass2 = useCallback(() => {
    setPassNumber(2);
    setSelectedClueId(null);
    setTowerReveal(null);
    setTimeLeft(config.guessTimer);
    setMaxTimer(config.guessTimer);
    setContestants((prev) =>
      prev.map((c) => ({
        ...c,
        pendingGuess: undefined,
        pendingClueId: undefined,
        hasSubmitted: false,
      }))
    );
    setPhase('GUESSING');
    setStatusBanner(`Round ${roundNumber} · Pass 2 — Highest cumulative score goes home!`);
  }, [config.guessTimer, roundNumber]);

  const handleAfterElimination = useCallback(() => {
    const remaining = contestantsRef.current.filter((c) => !c.eliminated);
    if (remaining.length <= 1 || config.format === 'quick') {
      const champ = remaining[0] ?? contestantsRef.current[0];
      setFinalistId(champ.id);
      const choices = pickFinalCategoryChoices(config.selectedCategories, usedQuestionIds);
      setFinalCategoryChoices(choices);
      setPhase('FINAL_CATEGORY_PICK');
      return;
    }

    if (roundNumber === 1) {
      loadRound('BOARD', 2, 1, usedQuestionIds, true);
    } else {
      loadRound('HEAD_TO_HEAD', 3, 1, usedQuestionIds, true);
    }
  }, [config.format, config.selectedCategories, loadRound, roundNumber, usedQuestionIds]);

  const handleAfterH2HQuestion = useCallback(() => {
    const champ = contestantsRef.current.find((c) => !c.eliminated && c.h2hWins >= 2);
    if (champ) {
      setFinalistId(champ.id);
      const choices = pickFinalCategoryChoices(config.selectedCategories, usedQuestionIds);
      setFinalCategoryChoices(choices);
      setPhase('FINAL_CATEGORY_PICK');
    } else {
      loadRound('HEAD_TO_HEAD', 3, passNumber + 1, usedQuestionIds, true);
    }
  }, [config.selectedCategories, loadRound, passNumber, usedQuestionIds]);

  // Auto-play progression helper when toggle is enabled
  useEffect(() => {
    if (!autoPlay) return;
    if (phase === 'PASS_SUMMARY') {
      const t = window.setTimeout(handleStartPass2, 2600);
      return () => window.clearTimeout(t);
    }
    if (phase === 'ELIMINATION') {
      const t = window.setTimeout(handleAfterElimination, 3600);
      return () => window.clearTimeout(t);
    }
    if (phase === 'H2H_RESULT') {
      const t = window.setTimeout(handleAfterH2HQuestion, 3000);
      return () => window.clearTimeout(t);
    }
  }, [autoPlay, phase, handleStartPass2, handleAfterElimination, handleAfterH2HQuestion]);

  // =========================================================================
  // Host Bulk Paste & Custom Question Injection
  // =========================================================================
  const handleHostBulkPaste = useCallback(
    (rawText: string): number => {
      const lines = rawText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const active = contestantsRef.current.filter((c) => !c.eliminated);
      let count = 0;

      lines.forEach((line, lineIdx) => {
        const sepIdx = line.indexOf(':');
        let target: Contestant | undefined;
        let guess = line;
        if (sepIdx > 0) {
          const namePart = line.slice(0, sepIdx).trim().toLowerCase();
          guess = line.slice(sepIdx + 1).trim();
          target = active.find((c) => c.name.toLowerCase().includes(namePart));
        }
        if (!target) {
          target = active.filter((c) => !c.hasSubmitted)[lineIdx] ?? active[lineIdx];
        }
        if (target && guess) {
          registerContestantGuess(target.id, guess);
          count += 1;
        }
      });
      return count;
    },
    [registerContestantGuess]
  );

  const handleLoadCustomQuestion = useCallback(
    (customQ: PointlessQuestion) => {
      revealRunIdRef.current += 1;
      const targetKind = customQ.kind === 'FINAL' ? 'OPEN' : customQ.kind;
      loadRound(targetKind, roundNumber, 1, usedQuestionIds, false, customQ);
    },
    [loadRound, roundNumber, usedQuestionIds]
  );

  const handleKickRemotePlayer = useCallback(
    (playerId: string) => {
      if (!roomCode) return;
      hostSocketRef.current?.emit('host:kick_player', { code: roomCode, playerId });
    },
    [roomCode]
  );

  const handleReturnToSetup = useCallback(() => {
    revealRunIdRef.current += 1;
    setPhase('SETUP');
    setTowerReveal(null);
    setRedXVisible(false);
  }, []);

  // =========================================================================
  // View Routing: Player Join Controller vs Setup vs Broadcast Stage
  // =========================================================================
  if (viewMode === 'join') {
    return (
      <PlayerJoinView
        initialRoomCode={initialJoinParam}
        onExitToHost={() => setViewMode('host')}
        darkMode={darkMode}
      />
    );
  }

  if (phase === 'SETUP') {
    return (
      <SetupScreen
        config={config}
        onChangeConfig={setConfig}
        roomCode={roomCode}
        remotePlayers={remotePlayers}
        onCreateLiveRoom={createLiveRoom}
        onStartShow={startShow}
        onOpenJoinMode={() => setViewMode('join')}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
      />
    );
  }

  const requiresClueSelection =
    currentQuestion?.kind === 'BOARD' || currentQuestion?.kind === 'HEAD_TO_HEAD';
  const selectedClueObj =
    selectedClueId && currentQuestion
      ? currentQuestion.answers.find((a) => a.id === selectedClueId) ?? null
      : null;

  const isFinalistHumanOrHost = Boolean(
    finalist && (finalist.isHuman || config.mode === 'host' || (!finalist.isBot && !finalist.isRemote))
  );

  const nextRoundTitle =
    config.format === 'quick' || roundNumber >= 2
      ? roundNumber === 2
        ? 'Head-to-Head'
        : 'The Jackpot Final'
      : 'Round 2 · Board Round';

  return (
    <div
      className={`pointless-root min-h-dvh flex flex-col transition-colors ${
        darkMode ? 'pl-stage-dark' : 'pl-stage-light'
      }`}
    >
      {/* Top Broadcast Studio Bar (Clean 3-zone structure) */}
      <header
        className={`w-full border-b px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 backdrop-blur-md shrink-0 ${
          darkMode
            ? 'border-[#F6C915]/25 bg-[#090C26]/92 text-white'
            : 'border-slate-200 bg-white/92 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleReturnToSetup}
            className="font-pl-display text-xl font-bold tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer"
          >
            POINTLESS <span className="text-[#F6C915]">LIVE</span>
          </button>
          <span className="hidden md:inline text-xs opacity-65 truncate">
            {roundLabel}
            {roomCode ? ` · Room ${roomCode}` : ''}
          </span>
        </div>

        {/* Center Live Jackpot & Timer */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-1.5 font-pl-mono text-sm sm:text-base font-extrabold text-[#F6C915] tabular-nums">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>£{jackpot.toLocaleString()}</span>
          </div>

          {(phase === 'GUESSING' || phase === 'FINAL_GUESSING') && (
            <div
              className={`flex items-center gap-1.5 font-pl-mono text-sm sm:text-base font-extrabold tabular-nums ${
                timeLeft <= 6 ? 'text-red-400' : darkMode ? 'text-cyan-300' : 'text-blue-700'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{timeLeft}s</span>
            </div>
          )}
        </div>

        {/* Right Studio Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            title="Toggle automatic round pacing"
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
              autoPlay
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : darkMode
                  ? 'bg-[#141A47] border-blue-400/25 text-blue-100 hover:border-[#F6C915]/50'
                  : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>Auto</span>
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
              darkMode
                ? 'bg-[#141A47] border-blue-400/25 text-[#FFE47A]'
                : 'bg-slate-100 border-slate-300 text-slate-800'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
              darkMode
                ? 'bg-[#141A47] border-blue-400/25 text-[#FFE47A]'
                : 'bg-slate-100 border-slate-300 text-slate-800'
            }`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setHostDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-[#1F2C7A] hover:bg-[#2A3CA1] border border-[#F6C915]/45 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5 text-[#FFE47A]" />
            <span className="hidden sm:inline">Host Controls</span>
          </button>
        </div>
      </header>

      {/* Main Broadcast Floor: Center Stage (Board + Pointless Tower + Podiums) + Right SidePanel */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 sm:py-5 grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left/Center Broadcast Stage (9 cols on xl) */}
        <section className="xl:col-span-9 flex flex-col gap-4 min-w-0">
          {/* Action / Status Strip */}
          <div
            className={`rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
              darkMode
                ? 'bg-[#101640]/90 border-blue-400/25 text-white'
                : 'bg-white border-slate-200 text-slate-900 shadow-xs'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {roomCode && (
                <span className="inline-flex items-center gap-1 text-xs font-pl-mono font-bold text-emerald-400 shrink-0">
                  <Radio className="w-3.5 h-3.5" />
                  {roomCode}
                </span>
              )}
              <p className="text-xs sm:text-sm font-semibold truncate">
                {h2hWinnerNote ?? statusBanner ?? 'Aim for the lowest correct score!'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {phase === 'GUESSING' && (
                <button
                  type="button"
                  onClick={runPassRevealSequence}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F6C915] hover:bg-[#FFE066] text-[#1A0D00] text-xs font-extrabold uppercase tracking-wide cursor-pointer whitespace-nowrap"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Reveal Column</span>
                </button>
              )}

              {phase === 'PASS_SUMMARY' && (
                <button
                  type="button"
                  onClick={handleStartPass2}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#F6C915] hover:bg-[#FFE066] text-[#1A0D00] text-xs font-extrabold uppercase tracking-wide cursor-pointer whitespace-nowrap"
                >
                  <span>Start Pass 2</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {phase === 'H2H_RESULT' && (
                <button
                  type="button"
                  onClick={handleAfterH2HQuestion}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#F6C915] hover:bg-[#FFE066] text-[#1A0D00] text-xs font-extrabold uppercase tracking-wide cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {contestants.some((c) => !c.eliminated && c.h2hWins >= 2)
                      ? 'Advance to Jackpot Final'
                      : 'Next Head-to-Head Question'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Focal Stage Split: Question Board (Left 8 cols) + Iconic Pointless Tower (Right 4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch flex-1">
            <div className="lg:col-span-8 flex flex-col">
              <QuestionBoard
                question={currentQuestion}
                phase={phase}
                roundLabel={roundLabel}
                passNumber={passNumber}
                boardTiles={boardTiles}
                selectedClueId={selectedClueId}
                onSelectClue={(id) => {
                  soundEngine.playTileFlip();
                  setSelectedClueId(id);
                }}
                claimedOpenAnswers={claimedOpenAnswers}
                showPointlessSummary={phase === 'PASS_SUMMARY' || phase === 'ELIMINATION'}
                finalSlots={finalSlots}
                activeFinalRevealIdx={activeFinalRevealIdx}
              />
            </div>

            <div className="lg:col-span-4 flex flex-col">
              <PointlessTower reveal={towerReveal} jackpot={jackpot} darkMode={darkMode} />
            </div>
          </div>

          {/* Studio Contestant Podiums */}
          <ContestantPodiums
            contestants={contestants}
            roundKind={currentQuestion?.kind ?? null}
            activeRevealContestantId={towerReveal?.contestantId ?? null}
            darkMode={darkMode}
          />
        </section>

        {/* Right Side Panel (3 cols on xl — Feud Live Template Layout) */}
        <section className="xl:col-span-3 flex flex-col">
          <SidePanel
            mode={config.mode}
            phase={phase}
            contestants={contestants}
            submissions={submissions}
            hofEntries={hofEntries}
            humanContestant={humanContestant}
            selectedClue={selectedClueObj}
            requiresClueSelection={Boolean(requiresClueSelection)}
            isFinalistHumanOrHost={isFinalistHumanOrHost}
            roomCode={roomCode}
            darkMode={darkMode}
            onHumanSubmit={(guess) => {
              if (humanContestant) {
                registerContestantGuess(
                  humanContestant.id,
                  guess,
                  selectedClueId ?? undefined
                );
              }
            }}
            onHostSubmitSingle={(contestantId, guess) => {
              registerContestantGuess(contestantId, guess, selectedClueId ?? undefined);
            }}
            onHostSubmitBulk={handleHostBulkPaste}
            onSubmitFinalAnswers={startFinalRevealSequence}
          />
        </section>
      </main>

      {/* Overlays & Studio Modals */}
      <RedXOverlay visible={redXVisible} label={redXLabel} />

      <EliminationModal
        open={phase === 'ELIMINATION'}
        roundNumber={roundNumber}
        eliminated={lastEliminated}
        advancing={contestants.filter((c) => !c.eliminated)}
        question={currentQuestion}
        nextRoundTitle={nextRoundTitle}
        onContinue={handleAfterElimination}
      />

      <FinalCategoryModal
        open={phase === 'FINAL_CATEGORY_PICK'}
        champion={finalist}
        jackpot={jackpot}
        choices={finalCategoryChoices}
        onPickCategory={handlePickFinalCategory}
      />

      <GameOverModal
        open={phase === 'GAME_OVER'}
        champion={finalist}
        jackpot={jackpot}
        jackpotWon={jackpotWon}
        finalSlots={finalSlots}
        finalQuestion={currentQuestion}
        onPlayAgain={startShow}
        onReturnToSetup={handleReturnToSetup}
      />

      <HostDrawer
        open={hostDrawerOpen}
        onClose={() => setHostDrawerOpen(false)}
        config={config}
        onChangeConfig={setConfig}
        roomCode={roomCode}
        remotePlayers={remotePlayers}
        onKickRemotePlayer={handleKickRemotePlayer}
        onForceRevealNow={runPassRevealSequence}
        onLoadCustomQuestion={handleLoadCustomQuestion}
        onRestartShow={startShow}
        onReturnToSetup={handleReturnToSetup}
      />
    </div>
  );
}
