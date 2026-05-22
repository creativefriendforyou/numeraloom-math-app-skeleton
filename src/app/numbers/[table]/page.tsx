"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  FACTORS,
  TABLES,
  chooseNextFactor,
  formatMs,
  getFactorStat,
  readProgress,
  recordAttempt,
  type ProgressState,
  writeProgress,
} from "@/lib/math-progress";

const keypadRows = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
  ["⌫", "0", "Clear"],
] as const;

type Feedback = {
  kind: "idle" | "correct" | "incorrect";
  message: string;
};

type EquationSnapshot = {
  id: number;
  table: number;
  factor: number;
  answerText: string;
};

const MAX_TRIES = 3;
const EQUATION_OUT_MS = 520;
const EQUATION_IN_DELAY_MS = 540;

export default function TablePage() {
  const params = useParams<{ table: string }>();
  const [resolvedTable, setResolvedTable] = useState<number | null>(null);
  const [progress, setProgress] = useState<ProgressState>({});
  const [factor, setFactor] = useState(1);
  const [answer, setAnswer] = useState("");
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [feedback, setFeedback] = useState<Feedback>({ kind: "idle", message: "" });
  const [tries, setTries] = useState(0);
  const [starAnimating, setStarAnimating] = useState(false);
  const [equationAnimating, setEquationAnimating] = useState(false);
  const [equationInstance, setEquationInstance] = useState(0);
  const [outgoingEquation, setOutgoingEquation] = useState<EquationSnapshot | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState<string | null>(null);

  useEffect(() => {
    const parsed = Number(params.table);
    setResolvedTable(TABLES.includes(parsed as (typeof TABLES)[number]) ? parsed : -1);
  }, [params.table]);

  useEffect(() => {
    const nextProgress = readProgress();
    setProgress(nextProgress);
  }, []);

  useEffect(() => {
    if (!resolvedTable || resolvedTable < 0) {
      return;
    }

    const nextFactor = chooseNextFactor(progress, resolvedTable);
    setFactor(nextFactor);
    setStartedAt(Date.now());
    setTries(0);
    setAnswer("");
    setFeedback({ kind: "idle", message: "" });
    setEquationAnimating(false);
    setOutgoingEquation(null);
    setRevealedAnswer(null);
    setEquationInstance((current) => current + 1);
  }, [resolvedTable]);

  const factorRows = useMemo(() => {
    if (!resolvedTable || resolvedTable < 0) {
      return [];
    }

    return FACTORS.map((currentFactor) => {
      const stat = getFactorStat(progress, resolvedTable, currentFactor);
      const accuracy = stat.attempts ? Math.round((stat.correct / stat.attempts) * 100) : null;
      return {
        factor: currentFactor,
        attempts: stat.attempts,
        accuracy,
        averageMs: stat.averageMs,
        bestMs: stat.bestMs,
      };
    }).sort((a, b) => (a.accuracy ?? -1) - (b.accuracy ?? -1) || b.averageMs - a.averageMs || a.factor - b.factor);
  }, [progress, resolvedTable]);

  const correctAnswer = resolvedTable && resolvedTable > 0 ? resolvedTable * factor : 0;

  function animateCorrectReaction(table: number, factorValue: number, answerText: string) {
    setStarAnimating(true);
    setEquationAnimating(true);
    setOutgoingEquation({
      id: Date.now(),
      table,
      factor: factorValue,
      answerText,
    });
    window.setTimeout(() => setStarAnimating(false), 140);
    window.setTimeout(() => {
      setEquationAnimating(false);
      setOutgoingEquation(null);
    }, EQUATION_OUT_MS);
  }

  function advanceToNextQuestion(table: number, nextProgress: ProgressState) {
    const nextFactor = chooseNextFactor(nextProgress, table);
    setFactor(nextFactor);
    setStartedAt(Date.now());
    setTries(0);
    setAnswer("");
    setFeedback({ kind: "idle", message: "" });
    setEquationAnimating(false);
    setRevealedAnswer(null);
    setEquationInstance((current) => current + 1);
  }

  function handleKeyPress(key: string) {
    setFeedback({ kind: "idle", message: "" });

    if (key === "⌫") {
      if (!answer) {
        return;
      }
      setAnswer((current) => current.slice(0, -1));
      return;
    }

    if (key === "Clear") {
      setAnswer("");
      return;
    }

    setAnswer((current) => {
      const next = current === "0" ? key : `${current}${key}`;
      return next.slice(0, 3);
    });
  }

  function handleSubmit() {
    if (!resolvedTable || resolvedTable < 0) {
      return;
    }

    if (!answer.trim()) {
      setFeedback({ kind: "incorrect", message: "Type an answer first." });
      return;
    }

    const table = resolvedTable;
    const numericAnswer = Number(answer);
    const isCorrect = numericAnswer === correctAnswer;
    const elapsedMs = Date.now() - startedAt;
    const nextProgress = recordAttempt(progress, table, factor, isCorrect, elapsedMs);
    const nextTries = tries + 1;

    writeProgress(nextProgress);
    setProgress(nextProgress);

    if (isCorrect) {
      animateCorrectReaction(table, factor, answer);
      setFeedback({
        kind: "correct",
        message: `Nice. ${table} × ${factor} = ${correctAnswer} in ${formatMs(elapsedMs)}.`,
      });
      window.setTimeout(() => advanceToNextQuestion(table, nextProgress), EQUATION_IN_DELAY_MS);
      return;
    }

    if (nextTries >= MAX_TRIES) {
      setAnswer("");
      setFeedback({
        kind: "incorrect",
        message: "",
      });
      setRevealedAnswer(String(correctAnswer));
      window.setTimeout(() => advanceToNextQuestion(table, nextProgress), 1100);
      return;
    }

    setTries(nextTries);
    setAnswer("");
    setFeedback({
      kind: "incorrect",
      message: "Try again.",
    });
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const key = event.key;

      if (/^[0-9]$/.test(key)) {
        event.preventDefault();
        handleKeyPress(key);
        return;
      }

      if (key === "Enter") {
        event.preventDefault();
        handleSubmit();
        return;
      }

      if (key === "Backspace") {
        event.preventDefault();
        handleKeyPress("⌫");
        return;
      }

      if (key === "c" || key === "C") {
        event.preventDefault();
        handleKeyPress("Clear");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [answer, correctAnswer, factor, progress, resolvedTable, startedAt, tries]);

  if (resolvedTable === null) {
    return <main className="flex min-h-screen items-center justify-center bg-background text-foreground">Loading…</main>;
  }

  if (resolvedTable < 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center text-foreground">
        <h1 className="text-3xl font-semibold">That table does not exist.</h1>
        <Link href="/" className="rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground">
          Back home
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="text-sm font-medium text-muted-foreground transition hover:text-foreground">
            ← Back to tables
          </Link>
          <div className="rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
            Table {resolvedTable}
          </div>
        </div>

        <section className="space-y-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-2xl shadow-black/20 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Learning module</div>
                <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{resolvedTable} times table</h1>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled
                  className="rounded-full border border-border bg-muted px-4 py-2 text-sm font-semibold text-muted-foreground opacity-70"
                >
                  Lesson soon
                </button>
                <div className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-slate-950">Quiz live</div>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <div className="rounded-3xl border border-dashed border-primary/35 bg-primary/5 p-5">
                <div className="flex h-full min-h-[18rem] items-center justify-center rounded-2xl border border-border/70 bg-card/70 p-5">
                  <div
                    className={`select-none text-8xl leading-none transition-transform duration-100 ease-out ${starAnimating ? "scale-125" : "scale-100"}`}
                    aria-label="character placeholder star"
                    role="img"
                  >
                    ⭐
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-background/50 p-6">
                <div className="flex h-full min-h-[18rem] flex-col items-center justify-center text-center">
                  <div className="relative flex min-h-[4.5rem] w-full items-center justify-center sm:min-h-[5.5rem]">
                    {outgoingEquation ? (
                      <div
                        key={`outgoing-${outgoingEquation.id}`}
                        className="equation-correct-out absolute inset-0 flex w-full items-center justify-center whitespace-nowrap text-4xl font-semibold text-green-400 drop-shadow-[0_0_18px_rgba(74,222,128,0.7)] sm:text-6xl"
                      >
                        <span>{outgoingEquation.table} × {outgoingEquation.factor} = </span>
                        <span className="inline-flex w-[3ch] items-center justify-start text-left">{outgoingEquation.answerText}</span>
                      </div>
                    ) : null}

                    {!outgoingEquation ? (
                      <div
                        key={equationInstance}
                        className="equation-pop-in relative w-full whitespace-nowrap text-4xl font-semibold text-foreground sm:text-6xl"
                      >
                        <span>{resolvedTable} × {factor} = </span>
                        <span className="inline-flex w-[3ch] items-center justify-start text-left">{answer || "?"}</span>
                      </div>
                    ) : null}
                  </div>

                  {revealedAnswer ? (
                    <div className="mt-8 text-center text-2xl font-semibold text-amber-300 sm:text-3xl">
                      {revealedAnswer}
                    </div>
                  ) : null}

                  <div className={`mt-4 min-h-6 text-center text-sm font-medium ${feedback.kind === "correct" ? "text-green-400" : feedback.kind === "incorrect" ? "text-amber-300" : "text-muted-foreground"}`}>
                    {feedback.message}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {keypadRows.flat().map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleKeyPress(key)}
                      className={`min-h-20 rounded-2xl border border-border text-2xl font-semibold transition hover:-translate-y-0.5 hover:border-primary/70 ${key === "Clear" ? "bg-muted text-muted-foreground" : key === "⌫" ? "bg-amber-500/15 text-amber-200" : "bg-card"}`}
                    >
                      {key}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex min-h-20 w-full items-center justify-center rounded-2xl bg-primary px-5 py-4 text-lg font-semibold text-primary-foreground transition hover:brightness-110"
                >
                  Submit
                </button>
              </div>
            </div>
          </div>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-2xl shadow-black/20 sm:p-8">
            <h2 className="text-xl font-semibold">Progress and struggle spots</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              This is the basic tracking layer so you can see which multiplication facts are slow or shaky.
            </p>

            <div className="mt-6 space-y-3">
              {factorRows.map((row) => (
                <div key={row.factor} className="rounded-2xl border border-border bg-background/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-lg font-semibold">{resolvedTable} × {row.factor}</div>
                    <div className="text-sm text-muted-foreground">{row.attempts} tries</div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <MiniStat label="Accuracy" value={row.accuracy === null ? "—" : `${row.accuracy}%`} />
                    <MiniStat label="Avg" value={row.attempts ? formatMs(row.averageMs) : "—"} />
                    <MiniStat label="Best" value={formatMs(row.bestMs)} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
      <div className="mt-2 text-base font-semibold">{value}</div>
    </div>
  );
}
