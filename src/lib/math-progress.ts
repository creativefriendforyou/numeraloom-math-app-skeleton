export const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export const FACTORS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export const STORAGE_KEY = "numeraloom-math-progress-v1";

export type FactorStat = {
  attempts: number;
  correct: number;
  averageMs: number;
  bestMs: number | null;
  lastMs: number | null;
};

export type ProgressState = Partial<Record<number, Partial<Record<number, FactorStat>>>>;

export const EMPTY_STAT: FactorStat = {
  attempts: 0,
  correct: 0,
  averageMs: 0,
  bestMs: null,
  lastMs: null,
};

export function readProgress(): ProgressState {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as ProgressState;
    return parsed ?? {};
  } catch {
    return {};
  }
}

export function writeProgress(progress: ProgressState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function getFactorStat(progress: ProgressState, table: number, factor: number): FactorStat {
  return progress[table]?.[factor] ?? EMPTY_STAT;
}

export function recordAttempt(progress: ProgressState, table: number, factor: number, isCorrect: boolean, elapsedMs: number) {
  const next: ProgressState = {
    ...progress,
    [table]: {
      ...(progress[table] ?? {}),
    },
  };

  const current = getFactorStat(progress, table, factor);
  const attempts = current.attempts + 1;
  const correct = current.correct + (isCorrect ? 1 : 0);
  const averageMs = Math.round(((current.averageMs * current.attempts) + elapsedMs) / attempts);
  const bestMs = current.bestMs === null ? elapsedMs : Math.min(current.bestMs, elapsedMs);

  next[table]![factor] = {
    attempts,
    correct,
    averageMs,
    bestMs,
    lastMs: elapsedMs,
  };

  return next;
}

export function getTableSummary(progress: ProgressState, table: number) {
  const stats = FACTORS.map((factor) => ({ factor, stat: getFactorStat(progress, table, factor) }));
  const attempted = stats.filter(({ stat }) => stat.attempts > 0);
  const attempts = attempted.reduce((sum, item) => sum + item.stat.attempts, 0);
  const correct = attempted.reduce((sum, item) => sum + item.stat.correct, 0);
  const accuracy = attempts ? Math.round((correct / attempts) * 100) : null;
  const hardest = attempted
    .map(({ factor, stat }) => ({
      factor,
      accuracy: stat.attempts ? stat.correct / stat.attempts : 1,
      averageMs: stat.averageMs,
      attempts: stat.attempts,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.averageMs - a.averageMs || a.attempts - b.attempts)[0] ?? null;

  return {
    attempts,
    accuracy,
    mastered: attempted.filter(({ stat }) => stat.attempts >= 3 && stat.correct / stat.attempts >= 0.8).length,
    hardest,
  };
}

export function chooseNextFactor(progress: ProgressState, table: number) {
  const weighted = FACTORS.flatMap((factor) => {
    const stat = getFactorStat(progress, table, factor);
    const accuracyPenalty = stat.attempts === 0 ? 3 : Math.max(1, Math.ceil((1 - stat.correct / stat.attempts) * 4));
    const attemptBoost = stat.attempts < 2 ? 2 : 1;
    const weight = accuracyPenalty + attemptBoost;
    return Array.from({ length: weight }, () => factor);
  });

  return weighted[Math.floor(Math.random() * weighted.length)] ?? 1;
}

export function formatMs(ms: number | null) {
  if (ms === null) {
    return "—";
  }

  if (ms < 1000) {
    return `${ms} ms`;
  }

  return `${(ms / 1000).toFixed(1)} s`;
}
