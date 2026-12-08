export type GameMode = 'live' | 'simulated' | 'host';

export type ShowFormat = 'full' | 'quick';

export type RoundKind = 'OPEN' | 'BOARD' | 'HEAD_TO_HEAD' | 'FINAL';

export type GamePhase =
  | 'SETUP'
  | 'GUESSING'
  | 'REVEALING'
  | 'PASS_SUMMARY'
  | 'ELIMINATION'
  | 'H2H_RESULT'
  | 'FINAL_CATEGORY_PICK'
  | 'FINAL_GUESSING'
  | 'FINAL_REVEALING'
  | 'GAME_OVER';

export interface PointlessAnswer {
  id: string;
  text: string;
  /** 0 = Pointless answer! 1..99 = number of surveyed people who gave it */
  score: number;
  /** Present on BOARD and HEAD_TO_HEAD rounds (e.g. anagram, missing vowels, year clue) */
  clue?: string;
  /** Optional subtitle/context on the board tile */
  clueHint?: string;
  /** Acceptable synonyms, abbreviations, or alternate spellings */
  aliases: string[];
  /** Optional short co-host trivia note */
  fact?: string;
}

export interface PointlessQuestion {
  id: string;
  kind: RoundKind;
  category: string;
  title: string;
  prompt: string;
  /** Displayed above the board: e.g. "We gave 100 people 100 seconds to name..." */
  surveyLine: string;
  /** Co-host desk summary / witty note shown after the round */
  cohostNote: string;
  answers: PointlessAnswer[];
  /** Realistic wrong or plausible guesses bots might make */
  botWrongGuesses?: string[];
}

export interface PassRecord {
  round: number;
  pass: number;
  guess: string;
  matchedText?: string;
  clueText?: string;
  score: number;
  isCorrect: boolean;
  isPointless: boolean;
  isDuplicate?: boolean;
}

export interface Contestant {
  id: string;
  name: string;
  avatarColor: string;
  isHuman: boolean;
  isBot: boolean;
  isRemote: boolean;
  eliminated: boolean;
  eliminatedRound?: number;
  /** Cumulative score in the current round (lowest is best!) */
  roundScore: number;
  /** Total score across the whole show */
  totalScore: number;
  /** Number of 0-point Pointless answers found in this show */
  pointlessCount: number;
  /** Head-to-Head round wins (first to 2 wins the trophy) */
  h2hWins: number;
  /** Submitted guess for the current active pass */
  pendingGuess?: string;
  pendingClueId?: string;
  hasSubmitted: boolean;
  passHistory: PassRecord[];
}

export interface FeedSubmission {
  id: string;
  contestantId: string;
  contestantName: string;
  avatarColor: string;
  guess: string;
  clueText?: string;
  status: 'pending' | 'correct' | 'pointless' | 'wrong' | 'duplicate';
  matchedAnswerText?: string;
  score?: number;
  timestamp: number;
}

export interface BoardTileState {
  answer: PointlessAnswer;
  revealed: boolean;
  claimedByName?: string;
  claimedByColor?: string;
  missedReveal?: boolean;
}

export interface TowerRevealState {
  contestantId: string;
  contestantName: string;
  avatarColor: string;
  guess: string;
  clueText?: string;
  matchedAnswerText: string | null;
  targetScore: number;
  isCorrect: boolean;
  isPointless: boolean;
  isDuplicate: boolean;
  currentDisplayScore: number;
  status: 'idle' | 'counting' | 'stopped' | 'wrong' | 'pointless';
  fact?: string;
}

export interface FinalGuessSlot {
  index: 0 | 1 | 2;
  guess: string;
  revealed: boolean;
  matchedAnswerText: string | null;
  score: number | null;
  isCorrect: boolean;
  isPointless: boolean;
  isDuplicate: boolean;
}

export interface GameConfig {
  mode: GameMode;
  format: ShowFormat;
  humanName: string;
  guessTimer: number;
  finalTimer: number;
  startingJackpot: number;
  selectedCategories: string[];
}

export interface HallOfFameEntry {
  name: string;
  trophies: number;
  pointlessAnswers: number;
  totalJackpotWon: number;
  gamesPlayed: number;
  lastPlayed: number;
}

export interface RemotePlayerInfo {
  id: string;
  name: string;
  avatarColor: string;
  connected: boolean;
}

/** Public snapshot broadcast over Socket.IO to connected player controllers (never leaks unrevealed scores!) */
export interface PublicRoomSnapshot {
  roomCode: string;
  phase: GamePhase;
  roundNumber: number;
  roundLabel: string;
  passNumber: number;
  timeLeft: number;
  maxTimer: number;
  jackpot: number;
  questionKind: RoundKind | null;
  category: string;
  title: string;
  prompt: string;
  surveyLine: string;
  boardClues: Array<{
    id: string;
    clue: string;
    clueHint?: string;
    revealed: boolean;
    revealedAnswer?: string;
    revealedScore?: number;
    claimedByName?: string;
  }>;
  contestants: Array<{
    id: string;
    name: string;
    avatarColor: string;
    eliminated: boolean;
    roundScore: number;
    h2hWins: number;
    hasSubmitted: boolean;
    pointlessCount: number;
  }>;
  finalistId: string | null;
  finalistName: string | null;
  finalCategoryChoices: Array<{ id: string; category: string; title: string }>;
  finalSlots: FinalGuessSlot[];
  activeTower: TowerRevealState | null;
  jackpotWon: boolean;
}
