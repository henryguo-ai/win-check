"use client";

import { type ReactNode, useState } from "react";
import { CLIENTS } from "@/data/clients";
import { evaluate, EXAM_CLIENT_ID, PLANTED, RUNS_PER_CASE, tally } from "@/data/expected";
import { REFERENCE } from "@/data/reference";
import { SAVED_READINGS } from "@/data/saved";
import type { Client } from "@/lib/types";
import { type Readings, TestsTable } from "./tests-table";
import { Card, SectionTitle } from "./ui/card";

const EXAM = CLIENTS.filter((c) => c.id === EXAM_CLIENT_ID);
const PRACTICE = CLIENTS.filter((c) => c.id !== EXAM_CLIENT_ID);

const caseCount = (clients: Client[]) => PLANTED.filter((p) => clients.some((c) => c.id === p.clientId)).length;

type All = Record<string, Readings | null>;

function savedReadings(): All {
  const all: All = {};
  for (const c of CLIENTS) {
    const saved = SAVED_READINGS[c.id];
    all[c.id] = saved ? { extractions: saved.extractions, label: `saved, ${saved.model}` } : null;
  }
  return all;
}

/** Cases right on every run, once every client in the group has its full set of runs. */
function aiScore(clients: Client[], all: All): { right: number | null; note: string } {
  const finished = clients.filter((c) => (all[c.id]?.extractions.length ?? 0) >= RUNS_PER_CASE);
  if (finished.length < clients.length) {
    const started = clients.some((c) => all[c.id]);
    return { right: null, note: started ? `AI run on ${finished.length} of ${clients.length} clients` : "AI not run yet" };
  }
  const right = clients.reduce((n, c) => n + tally(c, all[c.id]!.extractions).filter((t) => t.counts).length, 0);
  return { right, note: `right on all ${RUNS_PER_CASE} AI runs` };
}

function Score({ name, cases, right, note }: { name: string; cases: number; right: number | null; note: string }) {
  return (
    <div>
      <p className="text-small font-medium text-text">{name}</p>
      <p className="text-display font-semibold tabular-nums">
        {right === null ? "\u2013" : right} <span className="text-text-muted">/ {cases}</span>
      </p>
      <p className="text-small text-text-secondary">{note}</p>
    </div>
  );
}

/** The scores, the explanation passed in as children, then every case by client. */
export function TestsBoard({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<All>(savedReadings);
  const keyRight = CLIENTS.reduce((n, c) => n + evaluate(c, REFERENCE[c.id]).filter((r) => r.outcome.pass).length, 0);

  const group = (title: string, note: string, clients: Client[]) => {
    const id = title.toLowerCase() + "-title";
    return (
      <section aria-labelledby={id} className="mt-6">
        <SectionTitle id={id}>
          {title}: {caseCount(clients)} cases
        </SectionTitle>
        <p className="mt-1 max-w-[760px] text-small text-text-secondary">{note}</p>
        <div className="mt-3 grid gap-3">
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
      <Card className="mt-4 grid gap-4 sm:grid-cols-3" aria-live="polite">
        <Score name="Exam" cases={caseCount(EXAM)} {...aiScore(EXAM, all)} />
        <Score name="Practice" cases={caseCount(PRACTICE)} {...aiScore(PRACTICE, all)} />
        <Score name="Code only, given the answers" cases={PLANTED.length} right={keyRight} note="no AI in this number" />
      </Card>
      {children}
      {group("Practice", "The two clients I adjust the prompt on. A high score here is expected.", PRACTICE)}
      {group(
        "Exam",
        "Kept out of practice and run after the prompt stops changing. One limit: the first prompt draft was written with all three clients in view.",
        EXAM,
      )}
    </>
  );
}
