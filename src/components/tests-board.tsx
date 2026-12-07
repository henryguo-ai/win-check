"use client";

import { type ReactNode, useState } from "react";
import { CLIENTS } from "@/data/clients";
import { evaluate, EXAM_CLIENT_ID, PLANTED, RUNS_PER_CASE, tally } from "@/data/expected";
import { REFERENCE } from "@/data/reference";
import { SAVED_READINGS } from "@/data/saved";
import type { Client } from "@/lib/types";
import { cn } from "@/lib/cn";
import { shortDate } from "./quote";
import { type Readings, TestsTable } from "./tests-table";

const EXAM = CLIENTS.filter((c) => c.id === EXAM_CLIENT_ID);
const PRACTICE = CLIENTS.filter((c) => c.id !== EXAM_CLIENT_ID);

const caseCount = (clients: Client[]) => PLANTED.filter((p) => clients.some((c) => c.id === p.clientId)).length;

type All = Record<string, Readings | null>;

function savedReadings(): All {
  const all: All = {};
  for (const c of CLIENTS) {
    const saved = SAVED_READINGS[c.id];
    all[c.id] = saved ? { extractions: saved.extractions, label: `saved run of ${shortDate(saved.ranAt)}` } : null;
  }
  return all;
}

/** Cases right on every run, once every client in the group has its full set of runs. */
function aiScore(clients: Client[], all: All): { right: number | null; note: string } {
  const finished = clients.filter((c) => (all[c.id]?.extractions.length ?? 0) >= RUNS_PER_CASE);
  if (finished.length < clients.length) {
    const started = clients.some((c) => all[c.id]);
    return { right: null, note: started ? `Runs done on ${finished.length} of ${clients.length} clients.` : "Agent not run yet." };
  }
  const right = clients.reduce((n, c) => n + tally(c, all[c.id]!.extractions).filter((t) => t.counts).length, 0);
  return { right, note: `Right on all ${RUNS_PER_CASE} agent runs.` };
}

function Score({
  name,
  meaning,
  cases,
  right,
  note,
  plain,
}: {
  name: string;
  meaning: string;
  cases: number;
  right: number | null;
  note: string;
  /** A number with no AI in it gets no colour: it is not the result under test. */
  plain?: boolean;
}) {
  const tone = right === null ? "none" : plain ? "plain" : right === cases ? "good" : "serious";
  return (
    <li
      className={cn(
        "rounded-lg p-4",
        tone === "none" && "border border-border",
        tone === "plain" && "bg-surface-muted",
        tone === "good" && "bg-good-soft",
        tone === "serious" && "bg-serious-soft",
      )}
    >
      <p
        className={cn(
          "text-hero font-medium tracking-[-0.03em] tabular-nums",
          tone === "none" && "text-border-strong",
          tone === "plain" && "text-text",
          tone === "good" && "text-good",
          tone === "serious" && "text-serious",
        )}
      >
        {right === null ? "\u2013" : right}
        <span className="text-lead font-normal tracking-normal text-text-muted"> of {cases}</span>
      </p>
      <p className="mt-1 text-body font-medium text-text">{name}</p>
      <p className="text-label text-text-secondary">{meaning}</p>
      <p className="mt-1.5 text-label font-medium text-text-secondary">{note}</p>
    </li>
  );
}

/** The scores, the explanation passed in as children, then every case by client. */
export function TestsBoard({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<All>(savedReadings);
  const keyRight = CLIENTS.reduce((n, c) => n + evaluate(c, REFERENCE[c.id]).filter((r) => r.outcome.pass).length, 0);

  const group = (title: string, note: string, clients: Client[]) => {
    const id = title.toLowerCase() + "-title";
    return (
      <section aria-labelledby={id} className="mt-10">
        <h2 id={id} className="text-lead font-normal tracking-[-0.015em] text-text sm:text-display">
          {title}: {caseCount(clients)} cases
        </h2>
        <p className="mt-1 max-w-[760px] text-body text-text-secondary">{note}</p>
        <div className="mt-4 grid gap-4">
          {clients.map((c) => (
            <TestsTable
              key={c.id}
              client={c}
              reference={REFERENCE[c.id]}
              readings={all[c.id]}
              onReadings={(r) => setAll((prev) => ({ ...prev, [c.id]: r }))}
            />
          ))}
        </div>
      </section>
    );
  };

  return (
    <>
      <ul className="mt-7 grid gap-3 sm:grid-cols-3" aria-live="polite">
        <Score
          name="Exam"
          meaning="Run once, after the prompt stopped changing. The first prompt draft saw this client too."
          cases={caseCount(EXAM)}
          {...aiScore(EXAM, all)}
        />
        <Score
          name="Practice"
          meaning="The two clients the prompt may be adjusted on. A high score here is expected."
          cases={caseCount(PRACTICE)}
          {...aiScore(PRACTICE, all)}
        />
        <Score
          name="Code only"
          meaning="The code is handed a correct reading and has to reach the right verdict."
          cases={PLANTED.length}
          right={keyRight}
          note="No model call in this number."
          plain
        />
      </ul>
      {children}
      {group(
        "Exam",
        "Run once, after practice passed. One limit: the first prompt draft was written with all three clients in view.",
        EXAM,
      )}
      {group(
        "Practice",
        "The two clients the prompt may be adjusted on. The first draft passed, so the prompt was never changed.",
        PRACTICE,
      )}
    </>
  );
}
