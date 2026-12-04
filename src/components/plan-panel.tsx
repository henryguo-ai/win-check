"use client";

import { Check as CheckIcon, Copy, RotateCw, ShieldCheck, UserRoundCheck } from "lucide-react";
import { useState } from "react";
import type { Check, Client, Extraction, HypothesisResult, Plan, RunMeta } from "@/lib/types";
import { ACTION_LABEL, FACT_KIND_LABEL } from "@/lib/words";
import { ActionChip } from "./action-chip";
import { ChecksList } from "./checks-list";
import type { OpenSource } from "./quote";
import { Button } from "./ui/button";
import { Card, SectionTitle } from "./ui/card";

function planAsText(client: Client, plan: Plan): string {
  const lines = [`${client.name}: plan for the round after ${client.round.label}`, "", plan.headline, ""];
  plan.items.forEach((item, i) => {
    const ads = item.slots === 1 ? "1 ad" : `${item.slots} ads`;
    lines.push(`${i + 1}. ${ACTION_LABEL[item.action]}: ${item.title} (${ads})`);
    lines.push(`   Make: ${item.whatToMake}`);
    lines.push(`   Why: ${item.why}`);
    lines.push("");
  });
  if (plan.openQuestions.length > 0) {
    lines.push("Ask before briefing");
    for (const q of plan.openQuestions) lines.push(`- ${q}`);
  }
  return lines.join("\n");
}

export function PlanPanel({
  client,
  extraction,
  results,
  plan,
  checks,
  meta,
  stale,
  canRun,
  busy,
  onRedraft,
  onOpen,
}: {
  client: Client;
  extraction: Extraction;
  results: HypothesisResult[];
  plan: Plan | null;
  checks: Check[];
  meta: RunMeta;
  stale: boolean;
  canRun: boolean;
  busy: boolean;
  onRedraft: () => void;
  onOpen: OpenSource;
}) {
  const [copied, setCopied] = useState(false);
  const used = plan ? plan.items.reduce((s, i) => s + i.slots, 0) : 0;
  const testNumber = (id: string) => extraction.hypotheses.findIndex((h) => h.id === id) + 1;

  return (
    <section aria-labelledby="plan-title" className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <SectionTitle id="plan-title">Plan for the next round</SectionTitle>
        {plan && (
          <p className="text-small text-text-secondary">
            <span className="font-medium text-text tabular-nums">
              {used} of {client.nextRoundSlots}
            </span>{" "}
            ads planned
          </p>
        )}
      </div>

      {!plan && (
        <Card>
          <p className="text-body text-text-secondary">
            {busy ? "Drafting the plan from the evidence on the left." : "No plan yet for this reading."}
          </p>
          {!busy && canRun && (
            <Button variant="primary" size="sm" className="mt-3" onClick={onRedraft}>
              Draft the plan
            </Button>
          )}
        </Card>
      )}

      {plan && (
        <>
          <Card>
            <p className="text-label font-medium tracking-[0.02em] text-text-muted">
              {meta.source === "placeholder" ? "EXAMPLE PLAN, WRITTEN BY HAND" : "DRAFTED BY THE MODEL, CHECKED BY CODE"}
            </p>
            <p className="mt-1 text-body font-medium text-text">{plan.headline}</p>

            {stale && (
              <div className="mt-3 rounded-md border-l-2 border-caution bg-caution-soft py-2 pr-2 pl-3 text-small">
                <p className="text-text">
                  You overruled a verdict after this plan was written. Any action the evidence no longer allows has been
                  changed below.
                </p>
                {canRun && (
                  <Button size="sm" className="mt-2" onClick={onRedraft} disabled={busy}>
                    <RotateCw size={14} aria-hidden="true" />
                    Redraft the plan
                  </Button>
                )}
              </div>
            )}

            <ol className="mt-3 grid gap-0">
              {plan.items.map((item, i) => {
                const result = item.hypothesisId ? results.find((r) => r.hypothesisId === item.hypothesisId) : undefined;
                const facts = item.factIds
                  .map((id) => extraction.facts.find((f) => f.id === id))
                  .filter((f): f is NonNullable<typeof f> => Boolean(f));
                return (
                  <li key={i} className="border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <ActionChip action={item.action} />
                      <span className="text-small whitespace-nowrap text-text-secondary tabular-nums">
                        {item.slots === 0 ? "no new ads" : item.slots === 1 ? "1 ad" : `${item.slots} ads`}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-body font-semibold text-text">{item.title}</h3>
                    <p className="mt-0.5 text-small text-text">{item.whatToMake}</p>
                    <p className="mt-1 text-small text-text-secondary">{item.why}</p>

                    {item.changedFrom && (
                      <p className="mt-1.5 flex items-start gap-1 rounded-sm bg-caution-soft px-2 py-1 text-small text-caution">
                        <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        Changed by the checks. The draft said {ACTION_LABEL[item.changedFrom].toLowerCase()}, which the
                        evidence does not allow.
                      </p>
                    )}
                    {result?.override && (
                      <p className="mt-1.5 flex items-start gap-1 text-small text-text-secondary">
                        <UserRoundCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        Your call, not the numbers: {result.override.reason}
                      </p>
                    )}

                    <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-label text-text-muted">
                      {item.hypothesisId && testNumber(item.hypothesisId) > 0 && (
                        <a href={`#test-${item.hypothesisId}`} className="text-accent hover:underline">
                          From test {testNumber(item.hypothesisId)}
                        </a>
                      )}
                      {facts.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onOpen(f.source)}
                          className="text-left text-accent hover:underline"
                        >
                          {FACT_KIND_LABEL[f.kind]}: {f.summary.length > 46 ? `${f.summary.slice(0, 44)}…` : f.summary}
                        </button>
                      ))}
                    </p>
                  </li>
                );
              })}
            </ol>
          </Card>

          {plan.openQuestions.length > 0 && (
            <Card>
              <h3 className="text-small font-semibold">Ask before briefing</h3>
              <ul className="mt-1.5 grid list-disc gap-1 pl-4 text-small text-text">
                {plan.openQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </Card>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(planAsText(client, plan));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? <CheckIcon size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? "Copied" : "Copy the plan as text"}
            </Button>
          </div>
        </>
      )}

      <Card>
        <h3 className="text-small font-semibold">Checks that code ran on this page</h3>
        <p className="mt-0.5 mb-2 text-small text-text-secondary">
          The model reads and drafts. Code does the counting and checks every quote, number and action.
        </p>
        <ChecksList checks={checks} />
      </Card>
    </section>
  );
}
