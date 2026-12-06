"use client";

import { Bot, ChevronRight, Circle, CircleCheck, LoaderCircle, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** Where a run is. `since` is when the current step started; `read` is whether this run began by reading the documents. */
export type RunStep =
  | { step: "reading"; since: number; docs: number }
  | { step: "drafting"; since: number; read: boolean; docs?: number };

type Step = { key: string; who: "agent" | "code"; label: string };

function stepsFor(run: RunStep, docs: number): Step[] {
  const draft: Step[] = [
    { key: "draft", who: "agent", label: "Draft the plan" },
    { key: "check-plan", who: "code", label: "Check the plan" },
  ];
  // A redraft reuses the last reading, so it starts at the plan.
  if (run.step === "drafting" && !run.read) return draft;
  // During a run, the count includes a note that is not on the page yet.
  if (run.docs !== undefined) docs = run.docs;
  return [
    { key: "read", who: "agent", label: `Read ${docs} documents` },
    { key: "check-read", who: "code", label: "Check every quote" },
    ...draft,
  ];
}

function useElapsed(since: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [since]);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * The run as its real steps: the agent's two calls and the code checks after
 * each. The step that is running spins and counts up, so a long call doesn't
 * look stuck. Code checks take no time, so they tick the moment a call returns.
 */
export function RunProgress({ run, docs }: { run: RunStep; docs: number }) {
  const steps = stepsFor(run, docs);
  const active = run.step === "reading" ? "read" : "draft";
  const at = steps.findIndex((s) => s.key === active);
  const elapsed = useElapsed(run.since);

  return (
    <div role="status" aria-live="polite" className="mt-3 rounded-lg bg-accent-soft px-4 py-3">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-small">
        {steps.map((s, i) => {
          const state = i < at ? "done" : i === at ? "active" : "todo";
          const Who = s.who === "agent" ? Bot : ShieldCheck;
          return (
            <li key={s.key} className="flex items-center gap-2">
              {i > 0 && <ChevronRight size={14} className="text-border-strong" aria-hidden="true" />}
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
                  state === "active" && "bg-surface font-medium text-text shadow-[0_1px_2px_rgba(29,33,41,0.06)]",
                  state === "done" && "text-text-secondary",
                  state === "todo" && "text-text-muted",
                )}
              >
                {state === "done" ? (
                  <CircleCheck size={15} className="text-good" aria-hidden="true" />
                ) : state === "active" ? (
                  <LoaderCircle size={15} className="animate-spin text-accent" aria-hidden="true" />
                ) : (
                  <Circle size={15} aria-hidden="true" />
                )}
                <Who size={14} className={state === "todo" ? "text-text-muted" : "text-accent"} aria-hidden="true" />
                {s.label}
                {state === "active" && <span className="tabular-nums text-text-muted">{elapsed}</span>}
                <span className="sr-only">{state === "done" ? ", done" : state === "active" ? ", running" : ", next"}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** One line for the plan's status row: the step that is running and its time. */
export function RunProgressLine({ run, docs }: { run: RunStep; docs: number }) {
  const steps = stepsFor(run, docs);
  const active = run.step === "reading" ? "read" : "draft";
  const at = steps.findIndex((s) => s.key === active);
  const elapsed = useElapsed(run.since);
  return (
    <span className="inline-flex items-center gap-1.5 text-text">
      <LoaderCircle size={14} className="animate-spin text-accent" aria-hidden="true" />
      Step {at + 1} of {steps.length}: {steps[at].label.toLowerCase()}
      <span className="tabular-nums text-text-muted">{elapsed}</span>
    </span>
  );
}
