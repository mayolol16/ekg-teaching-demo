export type BlitzMode = 'sprint60' | 'speedrun10';

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  mode: BlitzMode;
  score: number;
  correct: number;
  total: number;
  accuracyPct: number;
  avgResponseSec: number;
  maxStreak: number;
  createdAt: string;
  isPar?: boolean;
}

const LEADERBOARD_KEY = 'ekg-studio-leaderboard-v1';

const DEFAULT_PAR_ENTRIES: LeaderboardEntry[] = [
  {
    id: 'par-sprint-attending',
    playerName: 'Attending Par',
    mode: 'sprint60',
    score: 2150,
    correct: 9,
    total: 9,
    accuracyPct: 100,
    avgResponseSec: 4.8,
    maxStreak: 9,
    createdAt: '2026-01-01T00:00:00.000Z',
    isPar: true,
  },
  {
    id: 'par-sprint-resident',
    playerName: 'Resident Par',
    mode: 'sprint60',
    score: 1420,
    correct: 7,
    total: 8,
    accuracyPct: 88,
    avgResponseSec: 6.4,
    maxStreak: 5,
    createdAt: '2026-01-01T00:00:00.000Z',
    isPar: true,
  },
  {
    id: 'par-sprint-ms3',
    playerName: 'MS3 Par',
    mode: 'sprint60',
    score: 860,
    correct: 5,
    total: 7,
    accuracyPct: 71,
    avgResponseSec: 8.1,
    maxStreak: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    isPar: true,
  },
  {
    id: 'par-run-attending',
    playerName: 'Attending Par',
    mode: 'speedrun10',
    score: 2480,
    correct: 10,
    total: 10,
    accuracyPct: 100,
    avgResponseSec: 3.9,
    maxStreak: 10,
    createdAt: '2026-01-01T00:00:00.000Z',
    isPar: true,
  },
  {
    id: 'par-run-resident',
    playerName: 'Resident Par',
    mode: 'speedrun10',
    score: 1790,
    correct: 9,
    total: 10,
    accuracyPct: 90,
    avgResponseSec: 5.5,
    maxStreak: 6,
    createdAt: '2026-01-01T00:00:00.000Z',
    isPar: true,
  },
  {
    id: 'par-run-ms3',
    playerName: 'MS3 Par',
    mode: 'speedrun10',
    score: 1120,
    correct: 7,
    total: 10,
    accuracyPct: 70,
    avgResponseSec: 7.4,
    maxStreak: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    isPar: true,
  },
];

/**
 * Points formula rewarding accuracy first and speed second:
 * - Correct: 100 base + up to 100 speed bonus (decaying linearly over 15s) + up to 100 streak bonus
 * - Wrong: -25 penalty so blind speed-clicking cannot beat accuracy
 */
export function calculateAnswerPoints(
  isCorrect: boolean,
  responseSec: number,
  nextStreak: number
): number {
  if (!isCorrect) return -25;
  const clampedSec = Math.max(0.2, responseSec);
  const speedBonus = Math.round(100 * Math.max(0, 1 - clampedSec / 15));
  const streakBonus = Math.min(Math.max(0, nextStreak - 1), 4) * 25;
  return 100 + speedBonus + streakBonus;
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
    return a.avgResponseSec - b.avgResponseSec;
  });
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return sortLeaderboard(DEFAULT_PAR_ENTRIES);
    }
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return sortLeaderboard(DEFAULT_PAR_ENTRIES);
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return sortLeaderboard(DEFAULT_PAR_ENTRIES);
    }
    return sortLeaderboard(parsed);
  } catch {
    return sortLeaderboard(DEFAULT_PAR_ENTRIES);
  }
}

export function saveLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export function addLeaderboardEntry(
  entries: LeaderboardEntry[],
  entry: LeaderboardEntry
): LeaderboardEntry[] {
  const combined = sortLeaderboard([...entries, entry]);
  // Keep top 25 per mode so localStorage stays compact
  const sprint = combined.filter((e) => e.mode === 'sprint60').slice(0, 25);
  const run10 = combined.filter((e) => e.mode === 'speedrun10').slice(0, 25);
  const next = sortLeaderboard([...sprint, ...run10]);
  saveLeaderboard(next);
  return next;
}

export function resetLeaderboardToPar(): LeaderboardEntry[] {
  const next = sortLeaderboard(DEFAULT_PAR_ENTRIES);
  saveLeaderboard(next);
  return next;
}
