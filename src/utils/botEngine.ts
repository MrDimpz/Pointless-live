import type {
  Contestant,
  HallOfFameEntry,
  PointlessAnswer,
  PointlessQuestion,
} from '../types/game';

const AVATAR_COLORS = [
  '#2563EB', // Cobalt
  '#7C3AED', // Royal Violet
  '#0891B2', // Studio Cyan
  '#D97706', // Trophy Amber
  '#059669', // Broadcast Emerald
  '#DB2777', // Studio Magenta
];

const BOT_PAIR_ROSTER = [
  { name: 'Clara & Dev', skill: 0.72 },
  { name: 'Oliver & Mae', skill: 0.65 },
  { name: 'Priya & Gareth', skill: 0.8 },
  { name: 'Hannah & Toby', skill: 0.58 },
  { name: 'Nadia & Ben', skill: 0.76 },
  { name: 'Sian & Marcus', skill: 0.69 },
];

export function pickAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

export function createSimulatedContestants(humanName: string): Contestant[] {
  const cleanName = humanName.trim() || 'You';
  const shuffledBots = [...BOT_PAIR_ROSTER].sort(() => Math.random() - 0.5).slice(0, 3);

  const human: Contestant = {
    id: 'human-1',
    name: cleanName,
    avatarColor: '#F59E0B',
    isHuman: true,
    isBot: false,
    isRemote: false,
    eliminated: false,
    roundScore: 0,
    totalScore: 0,
    pointlessCount: 0,
    h2hWins: 0,
    hasSubmitted: false,
    passHistory: [],
  };

  const bots: Contestant[] = shuffledBots.map((bot, idx) => ({
    id: `bot-${idx + 1}`,
    name: bot.name,
    avatarColor: pickAvatarColor(idx),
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

  return [human, ...bots];
}

export function createHostModeContestants(hostTeamName: string): Contestant[] {
  const first = hostTeamName.trim() || 'Podium 1';
  const names = [first, 'Podium 2', 'Podium 3', 'Podium 4'];
  return names.map((name, idx) => ({
    id: `host-podium-${idx + 1}`,
    name,
    avatarColor: pickAvatarColor(idx),
    isHuman: false,
    isBot: false,
    isRemote: false,
    eliminated: false,
    roundScore: 0,
    totalScore: 0,
    pointlessCount: 0,
    h2hWins: 0,
    hasSubmitted: false,
    passHistory: [],
  }));
}

/**
 * Generates a realistic TV-contestant guess for a bot:
 * - Avoids already-claimed answers in this round
 * - Usually picks mid-to-low scoring valid answers, occasionally risks a 0-point gem,
 *   and occasionally blanks/guesses a plausible wrong answer (100 points!).
 */
export function generateBotGuess(
  question: PointlessQuestion,
  claimedAnswerIds: Set<string>,
  difficultyBoost = 0
): { guess: string; clueId?: string } {
  const availableAnswers = question.answers.filter((a) => !claimedAnswerIds.has(a.id));

  // Chance of a plausible wrong answer (~18% in R1/R2, ~12% in Head-to-Head)
  const wrongChance = Math.max(0.08, 0.2 - difficultyBoost * 0.06);
  const roll = Math.random();

  if (availableAnswers.length === 0 || roll < wrongChance) {
    const decoys = question.botWrongGuesses ?? ['Pass', 'Unknown'];
    const wrongGuess = decoys[Math.floor(Math.random() * decoys.length)];
    if (question.kind === 'BOARD' || question.kind === 'HEAD_TO_HEAD') {
      const targetTile =
        availableAnswers[Math.floor(Math.random() * availableAnswers.length)] ?? question.answers[0];
      return { guess: wrongGuess, clueId: targetTile.id };
    }
    return { guess: wrongGuess };
  }

  // Sort by score descending to pick weighted toward realistic TV answers
  const sorted = [...availableAnswers].sort((a, b) => a.score - b.score);

  let chosen: PointlessAnswer;
  const obscureRoll = Math.random();
  if (obscureRoll < 0.14 + difficultyBoost * 0.08) {
    // Bold obscure pick (lowest quarter, potentially Pointless!)
    const lowSlice = sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.25)));
    chosen = lowSlice[Math.floor(Math.random() * lowSlice.length)];
  } else if (obscureRoll < 0.68) {
    // Solid mid-low pick
    const midStart = Math.floor(sorted.length * 0.2);
    const midEnd = Math.max(midStart + 1, Math.ceil(sorted.length * 0.72));
    const midSlice = sorted.slice(midStart, midEnd);
    chosen = midSlice[Math.floor(Math.random() * midSlice.length)];
  } else {
    // Safe higher-scoring pick
    const highSlice = sorted.slice(Math.floor(sorted.length * 0.55));
    chosen = highSlice[Math.floor(Math.random() * highSlice.length)];
  }

  return {
    guess: chosen.text,
    clueId: question.kind === 'BOARD' || question.kind === 'HEAD_TO_HEAD' ? chosen.id : undefined,
  };
}

// =========================================================================
// Hall of Fame localStorage persistence
// =========================================================================
const HOF_STORAGE_KEY = 'pointless_live_hof_v1';

export function loadHallOfFame(): HallOfFameEntry[] {
  try {
    const raw = window.localStorage.getItem(HOF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as HallOfFameEntry[];
  } catch {
    return [];
  }
}

export function recordHallOfFameResult(entry: {
  name: string;
  wonTrophy: boolean;
  pointlessCount: number;
  jackpotWonAmount: number;
}): HallOfFameEntry[] {
  const list = loadHallOfFame();
  const key = entry.name.trim().toLowerCase();
  if (!key) return list;

  const existing = list.find((item) => item.name.trim().toLowerCase() === key);
  if (existing) {
    existing.trophies += entry.wonTrophy ? 1 : 0;
    existing.pointlessAnswers += entry.pointlessCount;
    existing.totalJackpotWon += entry.jackpotWonAmount;
    existing.gamesPlayed += 1;
    existing.lastPlayed = Date.now();
  } else {
    list.push({
      name: entry.name.trim(),
      trophies: entry.wonTrophy ? 1 : 0,
      pointlessAnswers: entry.pointlessCount,
      totalJackpotWon: entry.jackpotWonAmount,
      gamesPlayed: 1,
      lastPlayed: Date.now(),
    });
  }

  const sorted = [...list].sort((a, b) => {
    if (b.totalJackpotWon !== a.totalJackpotWon) return b.totalJackpotWon - a.totalJackpotWon;
    if (b.trophies !== a.trophies) return b.trophies - a.trophies;
    return b.pointlessAnswers - a.pointlessAnswers;
  });

  try {
    window.localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(sorted.slice(0, 25)));
  } catch {
    // Ignore storage quota errors
  }
  return sorted.slice(0, 25);
}
