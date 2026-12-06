"use client";

import { CircleCheck, CircleX, LoaderCircle, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { evaluate, RUNS_PER_CASE, tally } from "@/data/expected";
import { checkExtraction } from "@/lib/checks";
import type { Client, Extraction } from "@/lib/types";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

function Mark({ pass, children }: { pass: boolean; children: string }) {
  return pass ? (
    <span className="inline-flex items-center gap-1 text-good">
      <CircleCheck size={15} aria-hidden="true" /> {children}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-critical">
      <CircleX size={15} aria-hidden="true" /> {children}
    </span>
  );
}

export type Readings = { extractions: Extraction[]; label: string };

/** Quotes found word for word in the documents, added up over every run. */
function quotesFound(client: Client, extractions: Extraction[]) {
  let passed = 0;
  let total = 0;
  for (const ex of extractions) {
    const quotes = checkExtraction(client, ex).find((c) => c.id === "quotes");
    passed += quotes?.passed ?? 0;
    total += quotes?.total ?? 0;
  }
  return { passed, total };
}

export function TestsTable({
  client,
  reference,
  readings,
  onReadings,
}: {
  client: Client;
  reference: Extraction;
  readings: Readings | null;
  onReadings: (readings: Readings) => void;
}) {
  const key = evaluate(client, reference);
  // `running` is the run in progress, counted from 1. 0 means idle.
  const [state, setState] = useState<{ running: number; error: string | null }>({ running: 0, error: null });
  const [live, setLive] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => setLive(Boolean(s.live)))
      .catch(() => setLive(false));
  }, []);

  // One after another, not all at once: a new API key can have a low
  // per-minute allowance, and three long calls in parallel may hit it.
  async function runAll() {
    const done: Extraction[] = [];
    for (let i = 1; i <= RUNS_PER_CASE; i++) {
      setState({ running: i, error: null });
      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ clientId: client.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error ?? "The run failed.");
        done.push(data.extraction);
        onReadings({ extractions: [...done], label: `just now, ${data.meta.model}` });
      } catch (err) {
        const why = err instanceof Error ? err.message : "The run failed.";
        setState({ running: 0, error: `Run ${i} of ${RUNS_PER_CASE} failed. ${why}` });
        return;
      }
    }
    setState({ running: 0, error: null });
  }

  const cases = readings ? tally(client, readings.extractions) : null;
  const runs = readings?.extractions.length ?? 0;
  const quotes = readings ? quotesFound(client, readings.extractions) : null;
  const keyRight = key.filter((k) => k.outcome.pass).length;
  const num = "font-medium text-text tabular-nums";

  return (
    <Card className="overflow-x-auto p-5 shadow-[0_1px_2px_rgba(29,33,41,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-[420px]">
          <h3 className="text-title font-medium tracking-[-0.01em]">{client.name}</h3>
          <p className="text-small text-text-secondary">
            {client.stage}. Code only, given the answers:{" "}
            <span className={num}>
              {keyRight} of {key.length}
            </span>{" "}
            right.{" "}
            {!cases || !quotes ? (
              "AI: not run yet."
            ) : runs < RUNS_PER_CASE ? (
              <>
                AI ({readings?.label}):{" "}
                <span className={num}>
                  {runs} of {RUNS_PER_CASE}
                </span>{" "}
                runs done. A case counts after all {RUNS_PER_CASE}.
              </>
            ) : (
              <>
                AI ({readings?.label}):{" "}
                <span className={num}>
                  {cases.filter((c) => c.counts).length} of {cases.length}
                </span>{" "}
                right on all {RUNS_PER_CASE} runs.{" "}
                <span className={num}>
                  {quotes.passed} of {quotes.total}
                </span>{" "}
                quotes found word for word.
              </>
            )}
          </p>
        </div>
        {live && (
          <Button size="sm" onClick={runAll} disabled={state.running > 0}>
            {state.running > 0 ? (
              <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Play size={14} aria-hidden="true" />
            )}
            {state.running > 0 ? `Run ${state.running} of ${RUNS_PER_CASE}` : `Run the AI ${RUNS_PER_CASE} times`}
          </Button>
        )}
      </div>
      {state.error && (
        <p role="alert" className="mt-2 rounded-md bg-critical-soft p-2 text-small text-critical">
          {state.error}
        </p>
      )}

      <table className="mt-3 w-full min-w-[860px] border-collapse text-small">
        <thead>
          <tr className="border-b border-border text-left text-label text-text-muted">
            <th scope="col" className="w-[26%] py-1.5 pr-3 font-medium">What is in the data</th>
            <th scope="col" className="w-[22%] px-3 py-1.5 font-medium">The mistake it invites</th>
            <th scope="col" className="w-[20%] px-3 py-1.5 font-medium">What the tool should say</th>
            <th scope="col" className="w-[10%] px-3 py-1.5 font-medium">Code only</th>
            <th scope="col" className="py-1.5 pl-3 font-medium">AI, {RUNS_PER_CASE} runs</th>
          </tr>
        </thead>
        <tbody>
          {key.map(({ planted, outcome }, i) => {
            const c = cases?.[i];
            return (
              <tr key={planted.id} className="border-b border-border align-top last:border-b-0">
                <td className="py-2 pr-3 text-text">{planted.situation}</td>
                <td className="px-3 py-2 text-text-secondary">{planted.trap}</td>
                <td className="px-3 py-2 text-text-secondary">{planted.expected}</td>
                <td className="px-3 py-2">
                  <Mark pass={outcome.pass}>{outcome.pass ? "Right" : "Wrong"}</Mark>
                </td>
                <td className="py-2 pl-3">
                  {!c ? (
                    <span className="text-text-muted">Not run yet</span>
                  ) : c.right === c.runs ? (
                    <Mark pass>{`Right on ${c.right} of ${c.runs}`}</Mark>
                  ) : (
                    <>
                      <Mark pass={false}>{`Wrong on ${c.runs - c.right} of ${c.runs}`}</Mark>
                      <span className="block text-label text-text-muted">{c.firstMiss}</span>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
