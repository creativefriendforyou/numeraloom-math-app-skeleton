"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TABLES, type ProgressState, getTableSummary, readProgress } from "@/lib/math-progress";

export default function HomePage() {
  const [progress, setProgress] = useState<ProgressState>({});

  useEffect(() => {
    setProgress(readProgress());
  }, []);

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-2xl shadow-black/20 sm:p-8">
          <div className="flex flex-col gap-3">
            <span className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">Numeraloom</span>
            <h1 className="text-3xl font-semibold sm:text-5xl">Math app skeleton</h1>
            <p className="max-w-3xl text-base text-muted-foreground sm:text-lg">
              Pick a multiplication table, skip lessons for now, and drill the quiz with a kid-friendly keypad.
              Progress stays on this device so you can quickly spot which facts still need work.
            </p>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {TABLES.map((table) => {
            const summary = getTableSummary(progress, table);

            return (
              <Link
                key={table}
                href={`/numbers/${table}`}
                className="group rounded-3xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-primary/80 hover:shadow-xl hover:shadow-primary/10"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Table</div>
                    <div className="mt-2 text-5xl font-semibold text-primary">{table}</div>
                  </div>
                  <div className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                    Quiz
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                  <Stat label="Attempts" value={summary.attempts.toString()} />
                  <Stat label="Accuracy" value={summary.accuracy === null ? "—" : `${summary.accuracy}%`} />
                  <Stat label="Mastered facts" value={`${summary.mastered}/10`} />
                  <Stat
                    label="Needs work"
                    value={summary.hardest ? `${table}×${summary.hardest.factor}` : "Start quiz"}
                  />
                </div>
              </Link>
            );
          })}
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-muted/60 p-3">
      <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{label}</div>
      <div className="mt-2 text-lg font-semibold">{value}</div>
    </div>
  );
}
